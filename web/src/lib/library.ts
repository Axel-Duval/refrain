import type { Song } from "@shared/songs.ts"
import { useSyncExternalStore } from "react"
import { api, ApiError } from "./api.ts"
import { createReloader } from "./reloader.ts"
import { onSignedInElsewhere } from "./signIn.ts"
import { readSnapshot, writeSnapshot } from "./snapshot.ts"
import type { Snapshot } from "./snapshot.ts"

// The songs of the device show at once, then follow the server whenever it answers.
export type LibraryState =
  | { readonly status: "loading" }
  | { readonly status: "unreachable" }
  | { readonly status: "anonymous" }
  // `expired`: the server wants a new sign-in. The songs stay readable, only changes need the session.
  | { readonly status: "ready"; readonly snapshot: Snapshot; readonly expired: boolean }

let state: LibraryState = { status: "loading" }
const listeners = new Set<() => void>()

const set = (next: LibraryState) => {
  state = next
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const reloader = createReloader<Snapshot>({
  load: async () => {
    const [user, songs] = await Promise.all([api.me(), api.listSongs()])
    return { user, songs }
  },
  apply: (snapshot) => {
    set({ status: "ready", snapshot, expired: false })
    void writeSnapshot(snapshot)
  },
  fail: (cause) => {
    const refused = cause instanceof ApiError && cause.status === 401
    if (state.status !== "ready") set({ status: refused ? "anonymous" : "unreachable" })
    else if (refused) set({ ...state, expired: true })
  }
})

// Applies a change the server accepted, without waiting for the next reload.
const change = (update: (songs: ReadonlyArray<Song>) => ReadonlyArray<Song>) => {
  if (state.status !== "ready") return
  reloader.changed()
  const snapshot = { user: state.snapshot.user, songs: update(state.snapshot.songs) }
  set({ status: "ready", snapshot, expired: false })
  void writeSnapshot(snapshot)
}

export const library = {
  // To call once, when the app starts.
  start: async () => {
    const refresh = () => {
      if (document.visibilityState === "visible" && navigator.onLine) void reloader.reload()
    }
    onSignedInElsewhere(refresh)
    document.addEventListener("visibilitychange", refresh)
    window.addEventListener("online", refresh)
    const snapshot = await readSnapshot()
    if (snapshot !== null) set({ status: "ready", snapshot, expired: false })
    await reloader.reload()
  },
  reload: reloader.reload,
  upsert: (song: Song) => change((songs) => [...songs.filter(({ id }) => id !== song.id), song]),
  drop: (id: string) => change((songs) => songs.filter((song) => song.id !== id)),
  signOut: async () => {
    try {
      await api.logout()
    } catch (error) {
      // A session that is already over is what was asked for. Anything else must be known: it is still open.
      if (!(error instanceof ApiError && error.status === 401)) throw error
    }
    reloader.changed()
    await writeSnapshot(null)
    set({ status: "anonymous" })
  }
}

export const useLibraryState = (): LibraryState => useSyncExternalStore(subscribe, () => state)

// For the pages, which only show once the songs are there.
export const useSnapshot = (): Snapshot => {
  const current = useLibraryState()
  if (current.status !== "ready") throw new Error("The songs are not loaded")
  return current.snapshot
}
