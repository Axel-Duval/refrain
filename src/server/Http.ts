import { Context, Duration, Effect, Layer, Redacted } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { Api, Authorization, CurrentUser } from "../shared/api.ts"
import { Auth } from "./Auth.ts"
import { SongImport } from "./SongImport.ts"
import { Songs } from "./Songs.ts"

export class Settings extends Context.Service<
  Settings,
  {
    readonly secureCookies: boolean
  }
>()("refrain/server/Settings") {}

export const AuthorizationLive = Layer.effect(
  Authorization,
  Effect.gen(function* () {
    const auth = yield* Auth
    return Authorization.of({
      session: Effect.fn(function* (httpEffect, { credential }) {
        const user = yield* auth.resolve(Redacted.value(credential))
        return yield* Effect.provideService(httpEffect, CurrentUser, user)
      })
    })
  })
)

const SessionHandlers = HttpApiBuilder.group(
  Api,
  "session",
  Effect.fnUntraced(function* (handlers) {
    const auth = yield* Auth
    const { secureCookies } = yield* Settings
    return handlers
      .handle("me", () => CurrentUser)
      .handle(
        "logout",
        Effect.fn(function* () {
          const token = yield* HttpApiBuilder.securityDecode(Authorization.security.session)
          yield* auth.revoke(Redacted.value(token))
          yield* HttpApiBuilder.securitySetCookie(Authorization.security.session, "", {
            httpOnly: true,
            sameSite: "lax",
            secure: secureCookies,
            path: "/",
            maxAge: Duration.zero
          })
        })
      )
  })
)

const SongsHandlers = HttpApiBuilder.group(
  Api,
  "songs",
  Effect.fnUntraced(function* (handlers) {
    const songs = yield* Songs
    const songImport = yield* SongImport
    return handlers
      .handle("list", () => Effect.flatMap(CurrentUser, (user) => songs.list(user.id)))
      .handle("create", ({ payload }) => Effect.flatMap(CurrentUser, (user) => songs.create(user.id, payload)))
      .handle("importUrl", ({ payload }) => songImport.fromUrl(payload.url))
      .handle("update", ({ params, payload }) => Effect.flatMap(CurrentUser, (user) => songs.update(user.id, params.id, payload)))
      .handle("remove", ({ params }) => Effect.flatMap(CurrentUser, (user) => songs.remove(user.id, params.id)))
  })
)

const BackupHandlers = HttpApiBuilder.group(
  Api,
  "backup",
  Effect.fnUntraced(function* (handlers) {
    const songs = yield* Songs
    return handlers
      .handle("export", () => Effect.flatMap(CurrentUser, (user) => songs.export(user.id)))
      .handle("restore", ({ payload }) => Effect.flatMap(CurrentUser, (user) => songs.restore(user.id, payload)))
  })
)

const SystemHandlers = HttpApiBuilder.group(Api, "system", (handlers) => Effect.succeed(handlers.handle("health", () => Effect.void)))

export const ApiHandlers = Layer.mergeAll(SessionHandlers, SongsHandlers, BackupHandlers, SystemHandlers)
