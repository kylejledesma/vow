import { Router } from 'express';
import { SetupSchema } from '@party/shared';
import { prisma } from '../db.js';
import { validateBody } from '../middleware/validate.js';
import { createSession } from '../lib/sessions.js';
import { badRequest, forbidden } from '../lib/httpErrors.js';
import { config } from '../config.js';

export const setupRouter = Router();

setupRouter.post('/setup', validateBody(SetupSchema), async (req, res) => {
  const existing = await prisma.wedding.findFirst();
  if (existing) return badRequest(res, 'Setup has already run');
  if (!config.setupToken || req.body.setupToken !== config.setupToken) {
    return forbidden(res, 'Invalid setup token');
  }

  const { coupleNames, weddingName, date, venueName, timezone, adminName, adminEmail } = req.body;

  const result = await prisma.$transaction(async (tx) => {
    const wedding = await tx.wedding.create({
      data: { name: weddingName, coupleNames, date, venueName, timezone },
    });
    const everyone = await tx.channel.create({
      data: { weddingId: wedding.id, name: 'Everyone', kind: 'all' },
    });
    const admin = await tx.member.create({
      data: {
        weddingId: wedding.id,
        email: adminEmail,
        displayName: adminName,
        roleTitle: 'Planner',
        isAdmin: true,
      },
    });
    await tx.channelMember.create({ data: { channelId: everyone.id, memberId: admin.id } });
    return { wedding, admin };
  });

  await createSession(res, result.admin.id);
  res.status(201).json({ weddingId: result.wedding.id, memberId: result.admin.id });
});
