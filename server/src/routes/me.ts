import { Router } from 'express';
import { UpdateMeSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

export const meRouter = Router();

meRouter.get('/me', requireMember, async (req, res) => {
  const member = await prisma.member.findUniqueOrThrow({ where: { id: req.member!.id } });
  const wedding = await prisma.wedding.findUniqueOrThrow({ where: { id: member.weddingId } });
  const memberships = await prisma.channelMember.findMany({ where: { memberId: member.id } });
  const unread: Record<string, number> = {};
  for (const m of memberships) {
    unread[m.channelId] = await prisma.message.count({
      where: {
        channelId: m.channelId,
        createdAt: { gt: m.lastReadAt },
        memberId: { not: member.id },
      },
    });
  }
  res.json({
    member: {
      id: member.id,
      displayName: member.displayName,
      email: member.email,
      phone: member.phone,
      roleTitle: member.roleTitle,
      inChargeOf: member.inChargeOf,
      isAdmin: member.isAdmin,
      isMusicMaster: member.isMusicMaster,
      notifPrefs: {
        chatMessages: member.notifChatMessages,
        announcements: member.notifAnnouncements,
        scheduleChanges: member.notifScheduleChanges,
        taskAssignments: member.notifTaskAssignments,
      },
    },
    wedding: {
      id: wedding.id,
      name: wedding.name,
      coupleNames: wedding.coupleNames,
      date: wedding.date,
      venueName: wedding.venueName,
      timezone: wedding.timezone,
      theme: { accent: wedding.themeAccent, bg: wedding.themeBg, paletteKey: wedding.themePaletteKey },
    },
    unreadByChannel: unread,
  });
});

meRouter.patch('/me', requireMember, validateBody(UpdateMeSchema), async (req, res) => {
  const { notifPrefs, ...rest } = req.body;
  const data: Record<string, unknown> = { ...rest };
  if (notifPrefs) {
    if (notifPrefs.chatMessages !== undefined) data.notifChatMessages = notifPrefs.chatMessages;
    if (notifPrefs.announcements !== undefined) data.notifAnnouncements = notifPrefs.announcements;
    if (notifPrefs.scheduleChanges !== undefined)
      data.notifScheduleChanges = notifPrefs.scheduleChanges;
    if (notifPrefs.taskAssignments !== undefined)
      data.notifTaskAssignments = notifPrefs.taskAssignments;
  }
  const updated = await prisma.member.update({ where: { id: req.member!.id }, data });
  res.json({ ok: true, displayName: updated.displayName });
});
