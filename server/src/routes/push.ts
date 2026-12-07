import { Router } from 'express';
import { PushSubscriptionSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { config } from '../config.js';

export const pushRouter = Router();

pushRouter.get('/push/public-key', requireMember, (_req, res) => {
  res.json({ publicKey: config.vapidPublicKey || null });
});

pushRouter.put('/push/subscription', requireMember, validateBody(PushSubscriptionSchema), async (req, res) => {
  await prisma.pushSubscription.upsert({
    where: { endpoint: req.body.endpoint },
    create: {
      memberId: req.member!.id,
      endpoint: req.body.endpoint,
      p256dh: req.body.keys.p256dh,
      auth: req.body.keys.auth,
      userAgent: req.get('user-agent') ?? null,
    },
    update: { memberId: req.member!.id, p256dh: req.body.keys.p256dh, auth: req.body.keys.auth },
  });
  res.status(204).end();
});

pushRouter.delete('/push/subscription', requireMember, async (req, res) => {
  const endpoint = typeof req.query.endpoint === 'string' ? req.query.endpoint : undefined;
  if (endpoint) {
    await prisma.pushSubscription.deleteMany({ where: { endpoint, memberId: req.member!.id } });
  }
  res.status(204).end();
});
