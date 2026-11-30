/* ours. service worker: push notifications only (no offline caching of private data). */
const IS_IOS = /iPhone|iPad|iPod/.test(self.navigator.userAgent) || (/Macintosh/.test(self.navigator.userAgent) && self.navigator.maxTouchPoints > 1);

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "ours. ♡", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    (async () => {
      // The number on the app icon: unread chat + unseen news, counted by the server.
      if (typeof data.badge === "number" && self.navigator.setAppBadge) {
        try {
          if (data.badge > 0) await self.navigator.setAppBadge(data.badge);
          else await self.navigator.clearAppBadge();
        } catch {
          /* not supported here */
        }
      }
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const visible = windows.find((c) => c.visibilityState === "visible" && c.focused);
      // The open app shows chats in-app; no double notification. Calls always ring.
      // iOS revokes push permission when a push shows nothing, so it always shows.
      if (visible && data.kind !== "call" && !IS_IOS) {
        // An older notification with the same tag (e.g. "ringing") is now outdated.
        if (data.tag) (await self.registration.getNotifications({ tag: data.tag })).forEach((n) => n.close());
        visible.postMessage({ type: "push", data });
        return;
      }
      await self.registration.showNotification(data.title || "ours. ♡", {
        body: data.body || "",
        tag: data.tag || undefined,
        renotify: !!data.tag,
        requireInteraction: !!data.requireInteraction,
        icon: "/icon",
        badge: "/icon",
        data: { url: data.url || "/" },
        timestamp: Date.now(),
        actions: data.kind === "call" ? [] : data.category === "chat" ? [{ action: "reply", title: "Antworten" }, { action: "open", title: "Öffnen" }] : [{ action: "open", title: "Ansehen" }],
        vibrate: data.kind === "call" ? [300, 150, 300, 150, 300] : data.kind === "reminder" ? [60, 80, 60] : data.category === "chat" || data.category === "affection" ? [120, 60, 120] : [80],
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin);
  // "Antworten" opens the chat with the keyboard ready.
  if (event.action === "reply") target.searchParams.set("focus", "1");
  const url = target.href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const c of windows) {
        if (new URL(c.url).origin === self.location.origin) {
          await c.focus();
          if (c.url !== url && "navigate" in c) await c.navigate(url).catch(() => {});
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
