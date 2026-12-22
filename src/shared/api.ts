import { Context } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiGroup, HttpApiMiddleware, HttpApiSchema, HttpApiSecurity } from "effect/http-api"
import { Schema } from "effect"
import { Backup, RestoreResult } from "./backup.ts"
import { ImportFailed, NotFound, Unauthorized } from "./errors.ts"
import { ImportUrlInput, Song, SongId, SongInput } from "./songs.ts"
import { User } from "./users.ts"

export class CurrentUser extends Context.Service<CurrentUser, User>()("refrain/CurrentUser") {}

export const SESSION_COOKIE = "refrain_session"

export class Authorization extends HttpApiMiddleware.Service<
  Authorization,
  {
    provides: CurrentUser
    requires: never
  }
>()("refrain/Authorization", {
  security: { session: HttpApiSecurity.apiKey({ key: SESSION_COOKIE, in: "cookie" }) },
  error: Unauthorized
}) {}

// Signing in is a browser navigation through the OpenID Connect provider, not a JSON call: its routes
// (/api/auth/oidc/start and /api/auth/oidc/callback) live outside this API, in src/server/OidcRoutes.ts.
export const SessionApi = HttpApiGroup.make("session")
  .add(HttpApiEndpoint.get("me", "/me", { success: User }), HttpApiEndpoint.post("logout", "/logout", { success: HttpApiSchema.NoContent }))
  .middleware(Authorization)
  .prefix("/api/auth")

// Songs belong to one account: every endpoint only sees those of the signed-in user.
export const SongsApi = HttpApiGroup.make("songs")
  .add(
    HttpApiEndpoint.get("list", "/", { success: Schema.Array(Song) }),
    HttpApiEndpoint.post("create", "/", { payload: SongInput, success: Song }),
    // Reads a song page from another site, to pre-fill the form; nothing is saved.
    HttpApiEndpoint.post("importUrl", "/import-url", { payload: ImportUrlInput, success: SongInput, error: ImportFailed }),
    HttpApiEndpoint.put("update", "/:id", { params: { id: SongId }, payload: SongInput, success: Song, error: NotFound }),
    HttpApiEndpoint.delete("remove", "/:id", { params: { id: SongId }, success: HttpApiSchema.NoContent, error: NotFound })
  )
  .middleware(Authorization)
  .prefix("/api/songs")

export const BackupApi = HttpApiGroup.make("backup")
  .add(
    HttpApiEndpoint.get("export", "/", { success: Backup }),
    HttpApiEndpoint.post("restore", "/", { payload: Backup, success: RestoreResult })
  )
  .middleware(Authorization)
  .prefix("/api/backup")

export const SystemApi = HttpApiGroup.make("system")
  .add(HttpApiEndpoint.get("health", "/health", { success: HttpApiSchema.NoContent }))
  .prefix("/api")

export class Api extends HttpApi.make("refrain").add(SessionApi, SongsApi, BackupApi, SystemApi) {}
