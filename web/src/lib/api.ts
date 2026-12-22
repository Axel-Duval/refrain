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

const messageOf = (status: number, body: unknown): string => {
  if (status === 400) return "Certaines informations sont invalides"
  if (typeof body === "object" && body !== null && "message" in body && typeof body.message === "string") return body.message
  return `Erreur inattendue (${status})`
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
    throw new ApiError(0, "Serveur injoignable. Vérifie ta connexion.")
  }
  if (response.status === 204) return undefined as T
  const data = parse(await response.text())
  if (!response.ok) throw new ApiError(response.status, messageOf(response.status, data))
  if (data === NOT_JSON) throw new ApiError(0, "Réponse inattendue du serveur")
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
