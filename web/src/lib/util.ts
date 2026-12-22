import { translate } from "../i18n/index.ts"
import { useEffect, useState } from "react"

export const useOnline = (): boolean => {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [])
  return online
}

// Keeps the screen on while mounted. The browser drops the lock whenever the page is hidden, so it is re-acquired on return.
export const useWakeLock = (): void => {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let pending = false
    let disposed = false
    const acquire = async () => {
      if (disposed || pending || document.visibilityState !== "visible" || (sentinel !== null && !sentinel.released)) return
      pending = true
      try {
        const lock = await navigator.wakeLock.request("screen")
        if (disposed) void lock.release()
        else sentinel = lock
      } catch {
        // Refused (battery saver, unsupported context): the screen simply follows the system timeout.
      } finally {
        pending = false
      }
    }
    const onVisibilityChange = () => void acquire()
    void acquire()
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      disposed = true
      document.removeEventListener("visibilitychange", onVisibilityChange)
      void sentinel?.release()
    }
  }, [])
}

export const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : translate("errors.unexpected"))

export const downloadFile = (filename: string, content: BlobPart, type: string): void => {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  // Some browsers start reading the file after the click returns: releasing it at once can cancel the download.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
