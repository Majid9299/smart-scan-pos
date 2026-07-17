const SHELL_CACHE = "smart-scan-shell-v1";
const MODEL_CACHE = "smart-scan-model-v1";

// Scope-relative (not hardcoded "/") so this works whether the app is
// served from the site root (local dev) or a subpath (GH Pages project site).
self.addEventListener("install", (event) => {
  const scope = self.registration.scope;
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll([scope, `${scope}manifest.json`]))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Model weight files (tfjs / mobilenet) are large and rarely change once
// downloaded, so they are cached permanently on first fetch. This is what
// lets product recognition keep working with zero connectivity after the
// first run on a device.
function isModelRequest(url) {
  return (
    url.includes("tfhub.dev") ||
    url.includes("storage.googleapis.com") ||
    url.pathname.endsWith(".json") ||
    url.pathname.endsWith(".bin")
  );
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (isModelRequest(url)) {
    event.respondWith(
      caches.open(MODEL_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const response = await fetch(event.request);
        if (response.ok) cache.put(event.request, response.clone());
        return response;
      })
    );
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(self.registration.scope))
    );
    return;
  }
});
