import { Router } from 'express';
import {
  JoinSchema,
  RecoverStartSchema,
  RecoverVerifySchema,
} from '@party/shared';
import { prisma } from '../db.js';
import { validateBody } from '../middleware/validate.js';
import { requireMember } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { sha256, randomSixDigitCode } from '../lib/tokens.js';
import { createSession, destroyCurrentSession } from '../lib/sessions.js';
import { notFound, badRequest } from '../lib/httpErrors.js';
import { emailAdapter } from '../adapters/email.js';
import { smsAdapter } from '../adapters/sms.js';
import { config } from '../config.js';

export const authRouter = Router();

authRouter.get('/invites/:token/preview', async (req, res) => {
  const tokenHash = sha256(req.params.token);
  const invite = await prisma.invite.findUnique({ where: { tokenHash } });
  if (!invite) return notFound(res, 'This invite link is not valid');
  if (invite.revokedAt || invite.acceptedMemberId || invite.expiresAt < new Date()) {
    return notFound(res, 'This invite link is no longer active');
  }
  const wedding = await prisma.wedding.findUnique({ where: { id: invite.weddingId } });
  if (!wedding) return notFound(res);
  res.json({
    coupleNames: wedding.coupleNames,
    date: wedding.date,
    venueName: wedding.venueName,
    roleTitle: invite.roleTitle,
    channelCount: invite.presetChannelIds.length,
    eventCount: await prisma.event.count({
      where: {
        weddingId: wedding.id,
        OR: [{ visibleToAll: true }, { teams: { some: { teamId: { in: invite.presetTeamIds } } } }],
      },
    }),
  });
});

authRouter.post(
  '/auth/join/:token',
  rateLimit({ windowMs: 60 * 60 * 1000, max: 20, keyFn: () => 'join' }),
  validateBody(JoinSchema),
  async (req, res) => {
    const tokenHash = sha256(req.params.token);

    // Already signed in on this device for this wedding? Say so instead of joining again.
    if (req.member) {
      const invite = await prisma.invite.findUnique({ where: { tokenHash } });
      if (invite && invite.weddingId === req.member.weddingId) {
        return res.json({ alreadyJoined: true, memberId: req.member.id });
      }
    }

    try {
      const member = await prisma.$transaction(
        async (tx) => {
          const invite = await tx.invite.findUnique({ where: { tokenHash } });
          if (!invite) throw new RouteNotFound('This invite link is not valid');
          if (invite.revokedAt || invite.acceptedMemberId || invite.expiresAt < new Date()) {
            throw new RouteNotFound('This invite link is no longer active');
          }
          const created = await tx.member.create({
            data: {
              weddingId: invite.weddingId,
              displayName: req.body.displayName,
              phone: req.body.phone || null,
              roleTitle: invite.roleTitle,
              isAdmin: invite.isAdmin,
              isMusicMaster: invite.isMusicMaster,
            },
          });
          for (const teamId of invite.presetTeamIds) {
            await tx.teamMember.create({ data: { teamId, memberId: created.id } });
          }
          for (const channelId of invite.presetChannelIds) {
            await tx.channelMember.create({ data: { channelId, memberId: created.id } });
          }
          // Serializable isolation means a second concurrent join on the same invite
          // aborts here with a serialization failure rather than silently succeeding,
          // so a double tap can never create two members.
          await tx.invite.update({
            where: { id: invite.id },
            data: { acceptedMemberId: created.id },
          });
          return created;
        },
        { isolationLevel: 'Serializable' },
      );
      await createSession(res, member.id);
      res.status(201).json({ memberId: member.id });
    } catch (err) {
      if (err instanceof RouteNotFound) return notFound(res, err.message);
      if (isSerializationFailure(err)) return notFound(res, 'This invite link is no longer active');
      throw err;
    }
  },
);

function isSerializationFailure(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    ((err as { code?: string }).code === 'P2034' || (err as { code?: string }).code === '40001')
  );
}

class RouteNotFound extends Error {}

const RECOVERY_CODE_TTL_MS = 10 * 60 * 1000;

authRouter.post(
  '/auth/recover/start',
  rateLimit({ windowMs: 60 * 60 * 1000, max: 5, keyFn: (req) => `recover:${req.body?.identifier}` }),
  validateBody(RecoverStartSchema),
  async (req, res) => {
    const identifier = req.body.identifier;
    const member = await prisma.member.findFirst({
      where: { OR: [{ email: identifier }, { phone: identifier }] },
    });
    if (member) {
      const code = randomSixDigitCode();
      const channel = member.email === identifier ? 'email' : 'sms';
      await prisma.recoveryCode.create({
        data: {
          memberId: member.id,
          channel,
          codeHash: sha256(code),
          expiresAt: new Date(Date.now() + RECOVERY_CODE_TTL_MS),
        },
      });
      if (channel === 'email') await emailAdapter.sendRecoveryCode(identifier, code);
      else await smsAdapter.sendRecoveryCode(identifier, code);
    }
    // Always 204, whether or not the identifier exists.
    res.status(204).end();
  },
);

authRouter.post(
  '/auth/recover/verify',
  rateLimit({ windowMs: 60 * 60 * 1000, max: 20, keyFn: (req) => `verify:${req.body?.identifier}` }),
  validateBody(RecoverVerifySchema),
  async (req, res) => {
    const { identifier, code } = req.body;
    const member = await prisma.member.findFirst({
      where: { OR: [{ email: identifier }, { phone: identifier }] },
    });
    if (!member) return badRequest(res, 'Invalid or expired code');

    const candidate = await prisma.recoveryCode.findFirst({
      where: { memberId: member.id, usedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!candidate || candidate.expiresAt < new Date() || candidate.attempts >= 5) {
      return badRequest(res, 'Invalid or expired code');
    }
    if (candidate.codeHash !== sha256(code)) {
      await prisma.recoveryCode.update({
        where: { id: candidate.id },
        data: { attempts: { increment: 1 } },
      });
      return badRequest(res, 'Invalid or expired code');
    }
    await prisma.recoveryCode.update({ where: { id: candidate.id }, data: { usedAt: new Date() } });
    await createSession(res, member.id);
    res.json({ memberId: member.id });
  },
);

authRouter.post('/auth/logout', requireMember, async (req, res) => {
  await destroyCurrentSession(req, res);
  res.status(204).end();
});

if (config.enableDevLogin) {
  authRouter.get('/dev/login/:persona', async (req, res) => {
    const member = await prisma.member.findFirst({
      where: { displayName: { equals: req.params.persona, mode: 'insensitive' } },
    });
    if (!member) return notFound(res, 'No seeded member with that name');
    await createSession(res, member.id, 'dev-login');
    res.redirect('/');
  });
}
