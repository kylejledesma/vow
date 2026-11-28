import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

// Avoid importing the full "webworker" lib (it conflicts with the project's
// "dom" lib), so the global scope and worker-only events below are typed
// minimally by hand instead.
interface PushEventLike extends Event {
  data: { json(): { title: string; body: string; url?: string } } | null;
  waitUntil(promise: Promise<unknown>): void;
}
interface NotificationClickEventLike extends Event {
  notification: Notification & { data?: { url?: string } };
  waitUntil(promise: Promise<unknown>): void;
}

declare const self: SerwistGlobalConfig & {
  __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  addEventListener(type: string, listener: EventListener): void;
  registration: { showNotification(title: string, options: NotificationOptions & { data?: unknown }): Promise<void> };
  clients: { openWindow(url: string): Promise<unknown> };
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
});

serwist.addEventListeners();

// Schedule, people and announcements stay readable offline via the Next.js
// data/route caching entries above (defaultCache covers pages, data and
// static assets). Push notifications are handled separately in Phase 1.
self.addEventListener("push", ((event: PushEventLike) => {
  if (!event.data) return;
  const { title, body, url } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      data: { url },
      icon: "/icons/icon-192.png",
    }),
  );
}) as EventListener);

self.addEventListener("notificationclick", ((event: NotificationClickEventLike) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/home";
  event.waitUntil(self.clients.openWindow(url));
}) as EventListener);
