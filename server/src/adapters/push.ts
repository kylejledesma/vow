import webpush from 'web-push';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { prisma } from '../db.js';

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

export interface PushAdapter {
  sendToMember(memberId: string, payload: PushPayload): Promise<void>;
}

let configured = false;
function ensureConfigured() {
  if (configured) return;
  if (config.vapidPublicKey && config.vapidPrivateKey) {
    webpush.setVapidDetails(config.vapidSubject, config.vapidPublicKey, config.vapidPrivateKey);
  }
  configured = true;
}

class WebPushAdapter implements PushAdapter {
  async sendToMember(memberId: string, payload: PushPayload): Promise<void> {
    if (!config.vapidPublicKey || !config.vapidPrivateKey) {
      logger.debug({ memberId, payload }, '[dev push] VAPID keys not set, skipping send');
      return;
    }
    ensureConfigured();
    const subs = await prisma.pushSubscription.findMany({ where: { memberId } });
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload),
        );
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => undefined);
        } else {
          logger.warn({ err: err?.message, memberId }, 'push send failed');
        }
      }
    }
  }
}

export const pushAdapter: PushAdapter = new WebPushAdapter();
