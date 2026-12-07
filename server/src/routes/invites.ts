import { Router } from 'express';
import { CreateInviteSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { randomToken, sha256 } from '../lib/tokens.js';
import { config } from '../config.js';
import { notFound } from '../lib/httpErrors.js';

export const invitesRouter = Router();

const INVITE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

invitesRouter.get('/invites', requireAdmin, async (req, res) => {
  const invites = await prisma.invite.findMany({
    where: { weddingId: req.member!.weddingId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(
    invites.map((i) => ({
      id: i.id,
      inviteeName: i.inviteeName,
      roleTitle: i.roleTitle,
      status: i.revokedAt ? 'revoked' : i.acceptedMemberId ? 'joined' : 'pending',
      createdAt: i.createdAt,
      expiresAt: i.expiresAt,
    })),
  );
});

invitesRouter.post('/invites', requireAdmin, validateBody(CreateInviteSchema), async (req, res) => {
  const token = randomToken();
  const invite = await prisma.invite.create({
    data: {
      weddingId: req.member!.weddingId,
      tokenHash: sha256(token),
      inviteeName: req.body.inviteeName,
      roleTitle: req.body.roleTitle,
      presetChannelIds: req.body.channelIds,
      presetTeamIds: req.body.teamIds,
      isMusicMaster: req.body.isMusicMaster,
      isAdmin: req.body.isAdmin,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    },
  });
  res.status(201).json({ id: invite.id, url: `${config.publicUrl}/join/${token}` });
});

invitesRouter.delete('/invites/:id', requireAdmin, async (req, res) => {
  const invite = await prisma.invite.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!invite) return notFound(res);
  await prisma.invite.update({ where: { id: invite.id }, data: { revokedAt: new Date() } });
  res.status(204).end();
});
