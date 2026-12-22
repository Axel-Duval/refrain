import { Layer } from "effect"
import { FetchHttpClient, HttpStaticServer } from "effect/http"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../shared/api.ts"
import { Auth } from "./Auth.ts"
import { databaseLayer } from "./Database.ts"
import { Delivery } from "./Delivery.ts"
import { ApiHandlers, AuthorizationLive, Settings } from "./Http.ts"
import { Oidc } from "./Oidc.ts"
import type { OidcSettings } from "./Oidc.ts"
import { OidcRoutes } from "./OidcRoutes.ts"
import { SecurityHeaders } from "./SecurityHeaders.ts"
import { SongImport } from "./SongImport.ts"
import { Songs } from "./Songs.ts"
import { Users } from "./Users.ts"

export interface AppOptions {
  readonly databaseFile: string
  // The OpenID Connect provider every sign-in goes through.
  readonly oidc: OidcSettings
  // Overrides the global fetch used for song imports (tests).
  readonly fetch?: typeof globalThis.fetch | undefined
  readonly webDir?: string | undefined
}

export const makeAppLayer = (options: AppOptions) => {
  const fetch = options.fetch === undefined ? Layer.empty : Layer.succeed(FetchHttpClient.Fetch, options.fetch)
  const services = Layer.mergeAll(
    Auth.layer,
    Users.layer,
    Songs.layer,
    Oidc.layer(options.oidc),
    SongImport.layer.pipe(Layer.provide(fetch))
  ).pipe(Layer.provideMerge(databaseLayer(options.databaseFile)))

  // A site served over https only ever gets its cookies back over https.
  const settings = Layer.succeed(Settings, { secureCookies: new URL(options.oidc.publicUrl).protocol === "https:" })

  const handlers = ApiHandlers.pipe(Layer.provide(AuthorizationLive), Layer.provide(settings), Layer.provide(services))
  const api = Layer.mergeAll(HttpApiBuilder.layer(Api).pipe(Layer.provide(handlers)), OidcRoutes.pipe(Layer.provide([settings, services])))

  if (options.webDir === undefined) return Layer.mergeAll(api, SecurityHeaders, Delivery)

  const web = HttpStaticServer.layer({ root: options.webDir, spa: true, cacheControl: "no-cache" })
  return Layer.mergeAll(api, web, SecurityHeaders, Delivery)
}
