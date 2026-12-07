import { Router } from 'express';
import {
  CreateChannelSchema,
  UpdateChannelSchema,
  MuteChannelSchema,
  ReadChannelSchema,
  SendMessageSchema,
} from '@party/shared';
import { prisma } from '../db.js';
import { requireMember, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { canReadChannel, canPostToChannel } from '../policy/index.js';
import { toPolicyMember } from '../lib/policyContext.js';
import { notFound, forbidden } from '../lib/httpErrors.js';
import { getIo } from '../realtime/io.js';
import { rejoinRoomsForMember } from '../realtime/sockets.js';

export const channelsRouter = Router();

async function loadPolicyChannel(channelId: string, weddingId: string) {
  const channel = await prisma.channel.findFirst({ where: { id: channelId, weddingId } });
  if (!channel) return null;
  const members = await prisma.channelMember.findMany({ where: { channelId } });
  return { channel, memberIds: members.map((m) => m.memberId) };
}

channelsRouter.get('/channels', requireMember, async (req, res) => {
  const memberships = await prisma.channelMember.findMany({
    where: { memberId: req.member!.id },
    include: { channel: true },
  });
  const result = await Promise.all(
    memberships.map(async (m) => {
      const memberCount = await prisma.channelMember.count({ where: { channelId: m.channelId } });
      const lastMessage = await prisma.message.findFirst({
        where: { channelId: m.channelId },
        orderBy: { createdAt: 'desc' },
      });
      const unread = await prisma.message.count({
        where: {
          channelId: m.channelId,
          createdAt: { gt: m.lastReadAt },
          memberId: { not: req.member!.id },
        },
      });
      return {
        id: m.channel.id,
        name: m.channel.name,
        kind: m.channel.kind,
        memberCount,
        muted: m.muted,
        unread,
        lastMessagePreview: lastMessage?.body.slice(0, 120) ?? null,
      };
    }),
  );
  res.json(result);
});

channelsRouter.post('/channels', requireAdmin, validateBody(CreateChannelSchema), async (req, res) => {
  const channel = await prisma.$transaction(async (tx) => {
    const created = await tx.channel.create({
      data: { weddingId: req.member!.weddingId, name: req.body.name, kind: 'custom' },
    });
    const memberIds = new Set([...req.body.memberIds, req.member!.id]);
    for (const memberId of memberIds) {
      await tx.channelMember.create({ data: { channelId: created.id, memberId } });
    }
    return created;
  });
  res.status(201).json({ id: channel.id, name: channel.name });
});

channelsRouter.patch('/channels/:id', requireAdmin, validateBody(UpdateChannelSchema), async (req, res) => {
  const channel = await prisma.channel.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!channel) return notFound(res);
  await prisma.$transaction(async (tx) => {
    if (req.body.name) await tx.channel.update({ where: { id: channel.id }, data: { name: req.body.name } });
    if (req.body.memberIds) {
      await tx.channelMember.deleteMany({ where: { channelId: channel.id } });
      for (const memberId of req.body.memberIds) {
        await tx.channelMember.create({ data: { channelId: channel.id, memberId } });
      }
      const io = getIo();
      if (io) {
        for (const memberId of req.body.memberIds) {
          await rejoinRoomsForMember(io, memberId);
          io.to(`member:${memberId}`).emit('access:changed', { id: memberId });
        }
      }
    }
  });
  res.json({ ok: true });
});

channelsRouter.put('/channels/:id/mute', requireMember, validateBody(MuteChannelSchema), async (req, res) => {
  const membership = await prisma.channelMember.findUnique({
    where: { channelId_memberId: { channelId: req.params.id, memberId: req.member!.id } },
  });
  if (!membership) return notFound(res);
  await prisma.channelMember.update({
    where: { channelId_memberId: { channelId: req.params.id, memberId: req.member!.id } },
    data: { muted: req.body.muted },
  });
  res.json({ ok: true });
});

channelsRouter.post('/channels/:id/read', requireMember, validateBody(ReadChannelSchema), async (req, res) => {
  const membership = await prisma.channelMember.findUnique({
    where: { channelId_memberId: { channelId: req.params.id, memberId: req.member!.id } },
  });
  if (!membership) return notFound(res);
  await prisma.channelMember.update({
    where: { channelId_memberId: { channelId: req.params.id, memberId: req.member!.id } },
    data: { lastReadAt: new Date(req.body.upTo) },
  });
  res.json({ ok: true });
});

channelsRouter.get('/channels/:id/messages', requireMember, async (req, res) => {
  const pc = await loadPolicyChannel(req.params.id, req.member!.weddingId);
  if (!pc) return notFound(res);
  const pm = await toPolicyMember(req.member!);
  if (!canReadChannel(pm, { id: pc.channel.id, memberIds: pc.memberIds })) return notFound(res);

  const limit = Math.min(parseInt(String(req.query.limit ?? '50'), 10) || 50, 100);
  const before = typeof req.query.before === 'string' ? req.query.before : undefined;

  const messages = await prisma.message.findMany({
    where: { channelId: pc.channel.id, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { member: { select: { displayName: true } } },
  });
  res.json({
    messages: messages.map((m) => ({
      id: m.id,
      channelId: m.channelId,
      memberId: m.memberId,
      memberName: m.member.displayName,
      body: m.body,
      clientId: m.clientId,
      createdAt: m.createdAt,
    })),
    nextCursor: messages.length === limit ? messages[messages.length - 1].createdAt.toISOString() : null,
  });
});

const sendMessageLimiter = rateLimit({
  windowMs: 10_000,
  max: 20,
  keyFn: (req) => `send:${req.member?.id ?? 'anon'}`,
});

channelsRouter.post(
  '/channels/:id/messages',
  requireMember,
  sendMessageLimiter,
  validateBody(SendMessageSchema),
  async (req, res) => {
  const pc = await loadPolicyChannel(req.params.id, req.member!.weddingId);
  if (!pc) return notFound(res);
  const pm = await toPolicyMember(req.member!);
  if (!canPostToChannel(pm, { id: pc.channel.id, memberIds: pc.memberIds })) return forbidden(res);

  const message = await prisma.message.upsert({
    where: { channelId_clientId: { channelId: pc.channel.id, clientId: req.body.clientId } },
    create: {
      channelId: pc.channel.id,
      memberId: req.member!.id,
      body: req.body.body,
      clientId: req.body.clientId,
    },
    update: {},
    include: { member: { select: { displayName: true } } },
  });

  const payload = {
    id: message.id,
    channelId: message.channelId,
    memberId: message.memberId,
    memberName: message.member.displayName,
    body: message.body,
    clientId: message.clientId,
    createdAt: message.createdAt,
  };
  getIo()?.to(`channel:${pc.channel.id}`).emit('message:new', payload);
  res.status(201).json(payload);
});
