import { Config, Schema } from "effect"
import type { OidcSettings } from "./Oidc.ts"

const isHttpUrl = (value: string) => URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol)

// Kept as written: the issuer must match the provider's own identifier exactly, trailing slash included.
const HttpUrl = (name: string) =>
  Config.schema(Schema.String.check(Schema.makeFilter((value: string) => isHttpUrl(value) || "must be an http or https address")), name)

// Sign-in goes through an OpenID Connect provider (Pocket ID, Authelia, Keycloak...), so all four are required.
const OidcConfig = Config.all({
  issuer: HttpUrl("OIDC_ISSUER"),
  clientId: Config.NonEmptyString("OIDC_CLIENT_ID"),
  clientSecret: Config.Redacted("OIDC_CLIENT_SECRET"),
  publicUrl: HttpUrl("PUBLIC_URL")
}).pipe(Config.map((settings): OidcSettings => settings))

export const AppConfig = Config.all({
  port: Config.Port("PORT").pipe(Config.withDefault(4343)),
  dataDir: Config.String("DATA_DIR").pipe(Config.withDefault("./data")),
  webDir: Config.String("WEB_DIR").pipe(Config.withDefault("./web/dist")),
  oidc: OidcConfig
})

export type AppConfig = Config.Success<typeof AppConfig>
