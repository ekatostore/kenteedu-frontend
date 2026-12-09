
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const DEVELOPMENT = VERSION === "dev";
const CODE = `kenteedu-code-${VERSION}`;
const PAGES = `kenteedu-pages-${VERSION}`;
const KEEP_PAGES = ["/attendance", "/exams/gradebook", "/changes", "/dashboard", "/offline"];
const MAX_CODE_FILES = 400;

function isPage(url) {
  return KEEP_PAGES.includes(url.pathname);
}

async function keepPage(path) {
  const response = await fetch(path, { credentials: "same-origin", cache: "no-store" });
  if (!response.ok || response.redirected) return;
  const pages = await caches.open(PAGES);
  await pages.put(path, response.clone());
  const html = await response.text();
  const files = new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) || []);
  const code = await caches.open(CODE);
  await Promise.all(
    [...files].map(async (file) => {
      if (await code.match(file, { ignoreVary: true })) return;
      const found = await fetch(file).catch(() => null);
      if (found && found.ok) await code.put(file, found);
    }),
  );
}

async function keepPages(paths) {
  for (const path of paths) await keepPage(path).catch(() => undefined);
}

async function trim() {
  const code = await caches.open(CODE);
  const keys = await code.keys();
  for (const request of keys.slice(0, Math.max(0, keys.length - MAX_CODE_FILES))) {
    await code.delete(request);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(keepPages(KEEP_PAGES).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("kenteedu-") && name !== CODE && name !== PAGES) {
          await caches.delete(name);
        }
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "keep" && Array.isArray(data.pages)) {
    const pages = data.pages.filter((page) => KEEP_PAGES.includes(page));
    event.waitUntil(keepPages(pages).then(trim));
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      (async () => {
        const code = await caches.open(CODE);
        if (DEVELOPMENT) {
          try {
            const response = await fetch(request);
            if (response.ok) event.waitUntil(code.put(request, response.clone()));
            return response;
          } catch {
            return (await code.match(request, { ignoreVary: true })) || Response.error();
          }
        }
        const kept = await code.match(request, { ignoreVary: true });
        if (kept) return kept;
        const response = await fetch(request);
        if (response.ok) event.waitUntil(code.put(request, response.clone()));
        return response;
      })(),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok && isPage(url) && !response.redirected) {
            const copy = response.clone();
            event.waitUntil(caches.open(PAGES).then((pages) => pages.put(url.pathname, copy)));
          }
          return response;
        } catch {
          const pages = await caches.open(PAGES);
          const kept = isPage(url) ? await pages.match(url.pathname, { ignoreVary: true }) : undefined;
          return kept || (await pages.match("/offline", { ignoreVary: true })) || Response.error();
        }
      })(),
    );
  }
});


function inAppLink(link) {
  return (
    typeof link === "string" &&
    link.startsWith("/") &&
    !link.startsWith("//") &&
    !link.startsWith("/\\")
  );
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: event.data ? event.data.text() : "" };
  }
  const title = data.title || data.school || "New notification";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      icon: "/pwa-icon/192",
      badge: "/pwa-icon/96",
      data: { link: inAppLink(data.link) ? data.link : "/notifications" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const wanted = event.notification.data && event.notification.data.link;
  const link = inAppLink(wanted) ? wanted : "/notifications";
  event.waitUntil(
    (async () => {
      const target = new URL(link, self.location.origin);
      if (target.origin !== self.location.origin) return;
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of open) {
        if (new URL(client.url).origin !== target.origin) continue;
        await client.focus();
        if ("navigate" in client) await client.navigate(target.href).catch(() => undefined);
        return;
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
