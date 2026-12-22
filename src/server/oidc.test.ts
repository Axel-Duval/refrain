import { Layer } from "effect"
import { HttpRouter, HttpServer } from "effect/http"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { makeAppLayer } from "./App.ts"
import { safeReturnTo } from "./Oidc.ts"
import { Client } from "./test-client.ts"
import type { Handler } from "./test-client.ts"
import { FakeOidcProvider, signIn } from "./test-oidc.ts"

let provider: FakeOidcProvider
let handler: Handler
let dispose: () => Promise<void>

const camille = { sub: "sub-camille", preferred_username: "camille", name: "Camille Martin", email: "camille@example.com" }
const axel = { sub: "sub-axel", preferred_username: "Axel", name: "Axel", email: "axel@example.com" }

beforeEach(() => {
  provider = new FakeOidcProvider()
  const web = HttpRouter.toWebHandler(
    makeAppLayer({ databaseFile: ":memory:", oidc: provider.settings }).pipe(Layer.provide(HttpServer.layerServices))
  )
  handler = (request) => web.handler(request)
  dispose = web.dispose
})

afterEach(() => dispose())

const startOf = async (client: Client, returnTo = "/") => {
  const start = await client.call("GET", `/api/auth/oidc/start?returnTo=${encodeURIComponent(returnTo)}`)
  expect(start.status).toBe(302)
  return start.headers.get("location")!
}

const callback = (client: Client, url: string) => {
  const parsed = new URL(url)
  return client.call("GET", `${parsed.pathname}${parsed.search}`)
}

describe("OpenID Connect sign-in", () => {
  it("sends the browser to the provider with PKCE, state and nonce, from a scoped short-lived cookie", async () => {
    const client = new Client(handler)
    const start = await client.call("GET", "/api/auth/oidc/start")
    const location = new URL(start.headers.get("location")!)
    expect(`${location.origin}${location.pathname}`).toBe("https://id.test/authorize")
    expect(Object.fromEntries(location.searchParams)).toMatchObject({
      client_id: "refrain",
      response_type: "code",
      redirect_uri: "http://localhost/api/auth/oidc/callback",
      scope: "openid profile email",
      code_challenge_method: "S256"
    })
    for (const param of ["state", "nonce", "code_challenge"]) expect(location.searchParams.get(param)).toMatch(/^[\w-]{20,}$/)
    const cookie = start.headers.getSetCookie().find((header) => header.startsWith("refrain_oidc="))!
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
    expect(cookie).toMatch(/Path=\/api\/auth\/oidc\/callback/i)
    expect(cookie).toMatch(/Max-Age=600/i)
    expect(cookie).not.toMatch(/Secure/i)
    expect(start.headers.get("cache-control")).toBe("no-store")
  })

  it("creates an account per person on the first sign-in", async () => {
    const first = new Client(handler)
    const done = await signIn(first, provider, axel)
    expect(done.status).toBe(302)
    expect(done.headers.get("location")).toBe("/")
    expect(done.headers.getSetCookie().find((header) => header.startsWith("refrain_session="))).toMatch(/HttpOnly/i)
    expect(first.cookies.has("refrain_oidc")).toBe(false)
    expect((await first.call("GET", "/api/auth/me")).json).toMatchObject({ displayName: "Axel" })

    const second = new Client(handler)
    await signIn(second, provider, camille)
    expect((await second.call("GET", "/api/auth/me")).json).toMatchObject({ displayName: "Camille Martin" })
  })

  it("finds the same account again by subject, and follows the display name", async () => {
    const client = new Client(handler)
    await signIn(client, provider, camille)
    const before = (await client.call("GET", "/api/auth/me")).json
    await client.call("POST", "/api/auth/logout")

    await signIn(client, provider, { ...camille, preferred_username: "cam", name: "Camille M." })
    const after = (await client.call("GET", "/api/auth/me")).json
    expect(after).toMatchObject({ id: before.id, displayName: "Camille M." })
  })

  it("reads the profile from userinfo when the ID token has none", async () => {
    provider.userinfoOnly = true
    const client = new Client(handler)
    await signIn(client, provider, camille)
    expect((await client.call("GET", "/api/auth/me")).json).toMatchObject({ displayName: "Camille Martin" })
    expect(provider.requests).toContain("GET /userinfo")
  })

  it("goes back to the page asked for, never to another site", async () => {
    const client = new Client(handler)
    expect((await signIn(client, provider, camille, "/songs/42?x=1")).headers.get("location")).toBe("/songs/42?x=1")
    expect((await signIn(client, provider, camille, "https://evil.test/")).headers.get("location")).toBe("/")
    expect(safeReturnTo("//evil.test")).toBe("/")
    expect(safeReturnTo("/\\evil.test")).toBe("/")
    expect(safeReturnTo("songs")).toBe("/")
    expect(safeReturnTo(null)).toBe("/")
  })

  it("refuses an answer that does not belong to this browser's attempt", async () => {
    const victim = new Client(handler)
    const attacker = new Client(handler)
    // Login CSRF: the attacker's own code, replayed in the victim's browser.
    const forged = provider.authorize(await startOf(attacker), camille)
    await startOf(victim)
    const answer = await callback(victim, forged)
    expect(answer.headers.get("location")).toBe("/?signInError=loginExpired")
    expect((await victim.call("GET", "/api/auth/me")).status).toBe(401)

    // No attempt cookie at all.
    const stranger = new Client(handler)
    expect((await callback(stranger, provider.authorize(await startOf(new Client(handler)), camille))).headers.get("location")).toBe(
      "/?signInError=loginExpired"
    )
  })

  it("refuses a code used twice", async () => {
    const client = new Client(handler)
    const location = await startOf(client)
    const answer = provider.authorize(location, camille)
    const attempt = client.cookies.get("refrain_oidc")!
    expect((await callback(client, answer)).headers.get("location")).toBe("/")
    client.cookies.set("refrain_oidc", attempt)
    expect((await callback(client, answer)).headers.get("location")).toBe("/?signInError=loginFailed")
  })

  it("reports a refusal by the provider and cleans the attempt up", async () => {
    const client = new Client(handler)
    const answer = await callback(client, provider.deny(await startOf(client)))
    expect(answer.status).toBe(302)
    expect(answer.headers.get("location")).toBe("/?signInError=loginDenied")
    expect(client.cookies.has("refrain_oidc")).toBe(false)
    expect((await client.call("GET", "/api/auth/me")).status).toBe(401)
  })

  it("reports an unreachable provider, and tries the discovery again on the next sign-in", async () => {
    provider.down = true
    const client = new Client(handler)
    const start = await client.call("GET", "/api/auth/oidc/start")
    expect(start.status).toBe(302)
    expect(start.headers.get("location")).toBe("/?signInError=providerUnreachable")

    provider.down = false
    expect((await signIn(client, provider, camille)).headers.get("location")).toBe("/")
  })

  it("rejects a forged session cookie and ends the session on logout", async () => {
    const forged = new Client(handler)
    forged.cookies.set("refrain_session", "forged")
    expect((await forged.call("GET", "/api/auth/me")).status).toBe(401)

    const client = new Client(handler)
    await signIn(client, provider, camille)
    const token = client.cookies.get("refrain_session")!
    expect((await client.call("POST", "/api/auth/logout")).status).toBe(204)
    const replay = new Client(handler)
    replay.cookies.set("refrain_session", token)
    expect((await replay.call("GET", "/api/auth/me")).status).toBe(401)
  })
})

describe("an http issuer", () => {
  it("is accepted when the administrator configures one, for a provider on a trusted network", async () => {
    const plain = new FakeOidcProvider("http://id.lan")
    const web = HttpRouter.toWebHandler(
      makeAppLayer({ databaseFile: ":memory:", oidc: plain.settings }).pipe(Layer.provide(HttpServer.layerServices))
    )
    try {
      const client = new Client((request) => web.handler(request))
      expect((await signIn(client, plain, camille)).headers.get("location")).toBe("/")
      expect((await client.call("GET", "/api/auth/me")).status).toBe(200)
    } finally {
      await web.dispose()
    }
  })
})
