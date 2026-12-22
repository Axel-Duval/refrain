import { isMessageKey, translate } from "../i18n/index.ts"
import type { Backup, RestoreResult } from "@shared/backup.ts"
import type { Song, SongInput } from "@shared/songs.ts"
import type { User } from "@shared/users.ts"

export class ApiError extends Error {
  // The HTTP status, 0 when the server is unreachable.
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// The code of a server error is what gets translated. Its English message is for a code this version does not know.
const messageOf = (status: number, body: unknown): string => {
  if (status === 400) return translate("errors.invalidInput")
  const { code, detail, message } = (typeof body === "object" && body !== null ? body : {}) as Readonly<Record<string, unknown>>
  const key = `errors.server.${String(code)}`
  if (isMessageKey(key)) return typeof detail === "string" ? `${translate(key)} (${detail})` : translate(key)
  return typeof message === "string" ? message : translate("errors.unexpectedStatus", { status })
}

const NOT_JSON = Symbol("not JSON")

// A proxy can answer with an HTML page: that must not surface as a raw SyntaxError.
const parse = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return NOT_JSON
  }
}

// The JSON is not decoded at runtime: for everything here the wire shape is the shape of the shared schema.
const send = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "content-type": "application/json" } })
    })
  } catch {
    throw new ApiError(0, translate("errors.unreachable"))
  }
  if (response.status === 204) return undefined as T
  const data = parse(await response.text())
  if (!response.ok) throw new ApiError(response.status, messageOf(response.status, data))
  if (data === NOT_JSON) throw new ApiError(0, translate("errors.invalidResponse"))
  return data as T
}

const songPath = (id: string) => `/api/songs/${encodeURIComponent(id)}`

// The endpoints of src/shared/api.ts. Failures reject with an ApiError.
export const api = {
  me: () => send<User>("GET", "/api/auth/me"),
  logout: () => send<void>("POST", "/api/auth/logout"),
  listSongs: () => send<ReadonlyArray<Song>>("GET", "/api/songs"),
  createSong: (input: SongInput) => send<Song>("POST", "/api/songs", input),
  updateSong: (id: string, input: SongInput) => send<Song>("PUT", songPath(id), input),
  removeSong: (id: string) => send<void>("DELETE", songPath(id)),
  importUrl: (url: string) => send<SongInput>("POST", "/api/songs/import-url", { url }),
  exportBackup: () => send<Backup>("GET", "/api/backup"),
  restoreBackup: (backup: unknown) => send<RestoreResult>("POST", "/api/backup", backup)
}
