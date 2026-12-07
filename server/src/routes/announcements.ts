import { Router } from 'express';
import { CreateAnnouncementSchema, UpdateAnnouncementSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { canReadAnnouncement } from '../policy/index.js';
import { toPolicyMember } from '../lib/policyContext.js';
import { notFound } from '../lib/httpErrors.js';
import { getIo } from '../realtime/io.js';
import { pushAdapter } from '../adapters/push.js';

export const announcementsRouter = Router();

async function serialize(a: {
  id: string;
  title: string;
  body: string;
  authorId: string;
  pinned: boolean;
  notify: boolean;
  createdAt: Date;
}) {
  const author = await prisma.member.findUnique({ where: { id: a.authorId } });
  const teams = await prisma.announcementTeam.findMany({ where: { announcementId: a.id } });
  const allTeams = await prisma.team.findMany({ where: { weddingId: author?.weddingId } });
  const everyone = teams.length >= allTeams.length && allTeams.length > 0;
  return {
    id: a.id,
    title: a.title,
    body: a.body,
    authorName: author?.displayName ?? 'Unknown',
    pinned: a.pinned,
    notify: a.notify,
    createdAt: a.createdAt,
    teamIds: teams.map((t) => t.teamId),
    audienceLabel: everyone ? 'Everyone' : undefined,
  };
}

announcementsRouter.get('/announcements', requireMember, async (req, res) => {
  const pm = await toPolicyMember(req.member!);
  const all = await prisma.announcement.findMany({
    where: { weddingId: req.member!.weddingId },
    orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
  });
  const withTeams = await Promise.all(
    all.map(async (a) => ({
      a,
      teamIds: (await prisma.announcementTeam.findMany({ where: { announcementId: a.id } })).map(
        (t) => t.teamId,
      ),
    })),
  );
  const visible = withTeams.filter(({ teamIds }) => canReadAnnouncement(pm, { teamIds }));
  res.json(await Promise.all(visible.map(({ a }) => serialize(a))));
});

announcementsRouter.post(
  '/announcements',
  requireAdmin,
  validateBody(CreateAnnouncementSchema),
  async (req, res) => {
    const announcement = await prisma.$transaction(async (tx) => {
      const created = await tx.announcement.create({
        data: {
          weddingId: req.member!.weddingId,
          title: req.body.title,
          body: req.body.body,
          authorId: req.member!.id,
          pinned: req.body.pinned,
          notify: req.body.notify,
        },
      });
      for (const teamId of req.body.teamIds) {
        await tx.announcementTeam.create({ data: { announcementId: created.id, teamId } });
      }
      return created;
    });

    getIo()?.to('wedding').emit('announcement:changed', { id: announcement.id });

    if (req.body.notify) {
      const recipients = await prisma.member.findMany({
        where: {
          weddingId: req.member!.weddingId,
          id: { not: req.member!.id },
          notifAnnouncements: true,
          teamMemberships: { some: { teamId: { in: req.body.teamIds } } },
        },
      });
      for (const r of recipients) {
        await pushAdapter.sendToMember(r.id, {
          title: announcement.title,
          body: announcement.body.slice(0, 80),
        });
      }
    }

    res.status(201).json(await serialize(announcement));
  },
);

announcementsRouter.patch(
  '/announcements/:id',
  requireAdmin,
  validateBody(UpdateAnnouncementSchema),
  async (req, res) => {
    const announcement = await prisma.announcement.findFirst({
      where: { id: req.params.id, weddingId: req.member!.weddingId },
    });
    if (!announcement) return notFound(res);
    const { teamIds, ...rest } = req.body;
    await prisma.$transaction(async (tx) => {
      if (Object.keys(rest).length > 0) {
        await tx.announcement.update({ where: { id: announcement.id }, data: rest });
      }
      if (teamIds) {
        await tx.announcementTeam.deleteMany({ where: { announcementId: announcement.id } });
        for (const teamId of teamIds) {
          await tx.announcementTeam.create({ data: { announcementId: announcement.id, teamId } });
        }
      }
    });
    getIo()?.to('wedding').emit('announcement:changed', { id: announcement.id });
    res.json({ ok: true });
  },
);

announcementsRouter.delete('/announcements/:id', requireAdmin, async (req, res) => {
  const announcement = await prisma.announcement.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!announcement) return notFound(res);
  await prisma.announcement.delete({ where: { id: announcement.id } });
  getIo()?.to('wedding').emit('announcement:changed', { id: announcement.id });
  res.status(204).end();
});
