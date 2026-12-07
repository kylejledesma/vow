import { Router } from 'express';
import { UpdateMemberSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { destroyAllSessionsForMember } from '../lib/sessions.js';
import { getIo } from '../realtime/io.js';
import { rejoinRoomsForMember } from '../realtime/sockets.js';

export const peopleRouter = Router();

peopleRouter.get('/people', requireMember, async (req, res) => {
  const members = await prisma.member.findMany({
    where: { weddingId: req.member!.weddingId },
    orderBy: { createdAt: 'asc' },
  });
  res.json(
    members.map((m) => ({
      id: m.id,
      displayName: m.displayName,
      roleTitle: m.roleTitle,
      inChargeOf: m.inChargeOf,
      email: m.email,
      phone: m.phone,
      isAdmin: m.isAdmin,
      isMusicMaster: m.isMusicMaster,
    })),
  );
});

peopleRouter.patch('/members/:id', requireAdmin, validateBody(UpdateMemberSchema), async (req, res) => {
  const { teamIds, channelIds, ...rest } = req.body;
  const member = await prisma.member.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!member) return res.status(404).json({ error: { code: 'not_found', message: 'Not found' } });

  await prisma.$transaction(async (tx) => {
    if (Object.keys(rest).length > 0) {
      await tx.member.update({ where: { id: member.id }, data: rest });
    }
    if (teamIds) {
      await tx.teamMember.deleteMany({ where: { memberId: member.id } });
      for (const teamId of teamIds) {
        await tx.teamMember.create({ data: { teamId, memberId: member.id } });
      }
    }
    if (channelIds) {
      await tx.channelMember.deleteMany({ where: { memberId: member.id } });
      for (const channelId of channelIds) {
        await tx.channelMember.create({ data: { channelId, memberId: member.id } });
      }
    }
  });

  const io = getIo();
  if (io) {
    await rejoinRoomsForMember(io, member.id);
    io.to(`member:${member.id}`).emit('access:changed', { id: member.id });
  }
  res.json({ ok: true });
});

peopleRouter.delete('/members/:id', requireAdmin, async (req, res) => {
  const member = await prisma.member.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!member) return res.status(404).json({ error: { code: 'not_found', message: 'Not found' } });
  await destroyAllSessionsForMember(member.id);
  await prisma.member.delete({ where: { id: member.id } });
  res.status(204).end();
});
