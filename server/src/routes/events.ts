import { Router } from 'express';
import { CreateEventSchema, UpdateEventSchema, parseTimeToMinutes } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { canReadEvent } from '../policy/index.js';
import { toPolicyMember } from '../lib/policyContext.js';
import { notFound, forbidden, badRequest } from '../lib/httpErrors.js';
import { getIo } from '../realtime/io.js';
import { pushAdapter } from '../adapters/push.js';
import { nowInTimezone, compareDayTime } from '../lib/time.js';

export const eventsRouter = Router();

async function serialize(e: {
  id: string;
  day: string;
  startMinutes: number;
  startTime: string;
  title: string;
  place: string;
  leadName: string;
  leadMemberId: string | null;
  visibleToAll: boolean;
}) {
  const teams = await prisma.eventTeam.findMany({ where: { eventId: e.id } });
  return {
    id: e.id,
    day: e.day,
    startTime: e.startTime,
    title: e.title,
    place: e.place,
    leadName: e.leadName,
    leadMemberId: e.leadMemberId,
    visibleToAll: e.visibleToAll,
    teamIds: teams.map((t) => t.teamId),
  };
}

eventsRouter.get('/events', requireMember, async (req, res) => {
  const scope = req.query.scope === 'all' ? 'all' : 'mine';
  if (scope === 'all' && !req.member!.isAdmin) return forbidden(res);

  const all = await prisma.event.findMany({
    where: { weddingId: req.member!.weddingId },
    orderBy: [{ day: 'asc' }, { startMinutes: 'asc' }],
  });

  let visible = all;
  if (scope === 'mine') {
    const pm = await toPolicyMember(req.member!);
    const withTeams = await Promise.all(
      all.map(async (e) => ({
        e,
        teamIds: (await prisma.eventTeam.findMany({ where: { eventId: e.id } })).map((t) => t.teamId),
      })),
    );
    visible = withTeams
      .filter(({ e, teamIds }) => canReadEvent(pm, { visibleToAll: e.visibleToAll, teamIds }))
      .map(({ e }) => e);
  }

  const wedding = await prisma.wedding.findUniqueOrThrow({ where: { id: req.member!.weddingId } });
  const { day: today, minutes: nowMinutes } = nowInTimezone(wedding.timezone);
  let upNextId: string | null = null;
  for (const e of visible) {
    if (compareDayTime(e.day, e.startMinutes, today, nowMinutes) >= 0) {
      upNextId = e.id;
      break;
    }
  }
  if (!upNextId && visible.length > 0) upNextId = visible[0].id;

  res.json({ events: await Promise.all(visible.map(serialize)), upNextId });
});

eventsRouter.post('/events', requireAdmin, validateBody(CreateEventSchema), async (req, res) => {
  const startMinutes = parseTimeToMinutes(req.body.startTime);
  if (startMinutes === null) return badRequest(res, 'Invalid start time');

  const event = await prisma.$transaction(async (tx) => {
    const created = await tx.event.create({
      data: {
        weddingId: req.member!.weddingId,
        day: req.body.day,
        startMinutes,
        startTime: req.body.startTime,
        title: req.body.title,
        place: req.body.place,
        leadName: req.body.leadName,
        leadMemberId: req.body.leadMemberId ?? null,
        visibleToAll: req.body.visibleToAll,
      },
    });
    for (const teamId of req.body.teamIds) {
      await tx.eventTeam.create({ data: { eventId: created.id, teamId } });
    }
    return created;
  });

  getIo()?.to('wedding').emit('event:changed', { id: event.id });
  await notifyAffected(
    req.member!.weddingId,
    req.member!.id,
    req.body.visibleToAll,
    req.body.teamIds,
    event.title,
    'added',
  );
  res.status(201).json(await serialize(event));
});

eventsRouter.patch('/events/:id', requireAdmin, validateBody(UpdateEventSchema), async (req, res) => {
  const event = await prisma.event.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!event) return notFound(res);
  const { teamIds, startTime, ...rest } = req.body;
  const data: Record<string, unknown> = { ...rest };
  if (startTime) {
    const mins = parseTimeToMinutes(startTime);
    if (mins === null) return badRequest(res, 'Invalid start time');
    data.startTime = startTime;
    data.startMinutes = mins;
  }
  await prisma.$transaction(async (tx) => {
    if (Object.keys(data).length > 0) await tx.event.update({ where: { id: event.id }, data });
    if (teamIds) {
      await tx.eventTeam.deleteMany({ where: { eventId: event.id } });
      for (const teamId of teamIds) {
        await tx.eventTeam.create({ data: { eventId: event.id, teamId } });
      }
    }
  });
  getIo()?.to('wedding').emit('event:changed', { id: event.id });
  const notifyTeamIds = teamIds ?? (await prisma.eventTeam.findMany({ where: { eventId: event.id } })).map((t) => t.teamId);
  await notifyAffected(
    req.member!.weddingId,
    req.member!.id,
    req.body.visibleToAll ?? event.visibleToAll,
    notifyTeamIds,
    req.body.title ?? event.title,
    'moved',
  );
  res.json({ ok: true });
});

eventsRouter.delete('/events/:id', requireAdmin, async (req, res) => {
  const event = await prisma.event.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!event) return notFound(res);
  const teamIds = (await prisma.eventTeam.findMany({ where: { eventId: event.id } })).map((t) => t.teamId);
  await prisma.event.delete({ where: { id: event.id } });
  getIo()?.to('wedding').emit('event:changed', { id: event.id });
  await notifyAffected(req.member!.weddingId, req.member!.id, event.visibleToAll, teamIds, event.title, 'removed');
  res.status(204).end();
});

async function notifyAffected(
  weddingId: string,
  actorId: string,
  visibleToAll: boolean,
  teamIds: string[],
  title: string,
  verb: 'added' | 'moved' | 'removed',
) {
  const recipients = await prisma.member.findMany({
    where: {
      weddingId,
      id: { not: actorId },
      notifScheduleChanges: true,
      ...(visibleToAll ? {} : { teamMemberships: { some: { teamId: { in: teamIds } } } }),
    },
  });
  for (const r of recipients) {
    await pushAdapter.sendToMember(r.id, { title: 'Schedule update', body: `${title} was ${verb}` });
  }
}
