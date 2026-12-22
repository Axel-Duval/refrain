import { useSyncExternalStore } from "react"

// Message that makes a waiting service worker take over, see web/public/sw.js.
const SKIP_WAITING = "skip-waiting"

// A new service worker that finished installing and waits for the page to accept it.
let waiting: ServiceWorker | null = null
let applying = false
const listeners = new Set<() => void>()

const setWaiting = (worker: ServiceWorker) => {
  waiting = worker
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const registerServiceWorker = (): void => {
  const { serviceWorker } = navigator
  // Reloading on every change of controller would also reload on the very first install, which claims the page.
  serviceWorker.addEventListener("controllerchange", () => {
    if (applying) window.location.reload()
  })
  // The list of files of a release is in an imported script: it must be looked up again too.
  void serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((registration) => {
    // Without a controller this is the first install: the worker activates by itself, there is nothing to offer.
    const offer = (worker: ServiceWorker | null) => {
      if (worker !== null && serviceWorker.controller !== null) setWaiting(worker)
    }
    offer(registration.waiting)
    registration.addEventListener("updatefound", () => {
      const installing = registration.installing
      installing?.addEventListener("statechange", () => {
        if (installing.state === "installed") offer(installing)
      })
    })
    // A page left open for days would only look for a release when reloaded.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registration.update().catch(() => undefined)
    })
  })
}

// `apply` activates the waiting version; the page reloads by itself once it has taken over.
export const useUpdate = (): { readonly ready: boolean; readonly apply: () => void } => {
  const worker = useSyncExternalStore(subscribe, () => waiting)
  return {
    ready: worker !== null,
    apply: () => {
      applying = true
      worker?.postMessage(SKIP_WAITING)
    }
  }
}
