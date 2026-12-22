// Keeps the app itself on the device, so it opens without a connection. A release is stored whole, in its own cache:
// the pages of one release never run with the files of another. The songs are not handled here, see web/src/lib/snapshot.ts.
// precache.js is written by the build (web/vite.config.ts): it defines RELEASE and FILES.
importScripts("/precache.js")

const PREFIX = "app-"
const CACHE = PREFIX + RELEASE

self.addEventListener("install", (event) => {
  // No skipWaiting: the page offers the new version and asks for it, so a release never lands in the middle of a song.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "no-cache" })))))
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") void self.skipWaiting()
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return
  const key = request.mode === "navigate" ? "/" : url.pathname
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(key))
      .then((stored) => stored ?? fetch(request))
  )
})
