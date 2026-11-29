import { sendNotification, setVapidDetails, type PushSubscription } from "web-push";

let configured = false;

function ensureConfigured() {
  if (configured) return;
  setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  configured = true;
}

export type StoredSubscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

/** Sends one push; swallows per-subscription failures so one dead device
 * (expired subscription, etc) doesn't block notifying everyone else. */
export async function sendPush(subscription: StoredSubscription, payload: object) {
  ensureConfigured();
  try {
    await sendNotification(subscription as PushSubscription, JSON.stringify(payload));
    return { ok: true as const };
  } catch (error) {
    console.error("Push send failed", error);
    return { ok: false as const, error };
  }
}
