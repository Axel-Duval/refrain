import type { Song } from "@shared/songs.ts"
import type { User } from "@shared/users.ts"

// The whole songbook of the signed-in user, kept on the device so that every song opens without a connection.
export interface Snapshot {
  readonly user: User
  readonly songs: ReadonlyArray<Song>
}

// Cache Storage rather than localStorage, which holds a few megabytes at most. The service worker leaves this cache alone.
const CACHE = "library"
const KEY = "/library.json"

// Absent on a plain http address, where the app only works online.
const open = async (): Promise<Cache | null> => ("caches" in window ? caches.open(CACHE) : null)

export const readSnapshot = async (): Promise<Snapshot | null> => {
  try {
    const response = await (await open())?.match(KEY)
    return response === undefined ? null : ((await response.json()) as Snapshot)
  } catch {
    return null
  }
}

// One write at a time, so that the last one asked for is the one that stays.
let queue: Promise<void> = Promise.resolve()

export const writeSnapshot = (snapshot: Snapshot | null): Promise<void> => {
  queue = queue
    .then(async () => {
      const cache = await open()
      if (snapshot === null) await cache?.delete(KEY)
      else await cache?.put(KEY, Response.json(snapshot))
    })
    .catch((error: unknown) => console.error("The songs could not be stored on this device", error))
  return queue
}
