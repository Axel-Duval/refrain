import { Layer } from "effect"
import { HttpRouter, HttpServer } from "effect/http"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { makeAppLayer } from "./App.ts"
import { Client } from "./test-client.ts"
import { FakeOidcProvider, signIn } from "./test-oidc.ts"
import { BOITE_URL, boiteAChansonsPage, SONG_URL, ultimateGuitarPage } from "./test-pages.ts"

const SONG = { title: "Petit vent", artist: "Les Éoliennes", content: "[Bm]Un petit vent", capo: 0, tuning: "", sourceUrl: "" }

let site: (url: string) => Response | Promise<Response>
let fetched: Array<string>
let axel: Client
let camille: Client
let anonymous: Client
let dispose: () => Promise<void>

beforeEach(async () => {
  const provider = new FakeOidcProvider()
  fetched = []
  site = () => new Response(ultimateGuitarPage())
  const web = HttpRouter.toWebHandler(
    makeAppLayer({
      databaseFile: ":memory:",
      oidc: provider.settings,
      fetch: async (input) => {
        fetched.push(String(input))
        return site(String(input))
      }
    }).pipe(Layer.provide(HttpServer.layerServices))
  )
  dispose = web.dispose
  const client = () => new Client((request) => web.handler(request))
  axel = client()
  camille = client()
  anonymous = client()
  await signIn(axel, provider, { sub: "axel", name: "Axel" })
  await signIn(camille, provider, { sub: "camille", name: "Camille" })
})

afterEach(() => dispose())

describe("songs", () => {
  it("need a session", async () => {
    expect((await anonymous.call("GET", "/api/songs")).status).toBe(401)
    expect((await anonymous.call("POST", "/api/songs/import-url", { url: SONG_URL })).status).toBe(401)
    expect((await anonymous.call("GET", "/api/backup")).status).toBe(401)
    expect(fetched).toEqual([])
  })

  it("are created, changed and removed", async () => {
    const created = await axel.call("POST", "/api/songs", SONG)
    expect(created.status).toBe(200)
    expect(created.json).toMatchObject(SONG)
    const path = `/api/songs/${created.json.id}`
    const updated = await axel.call("PUT", path, { ...SONG, title: "Grand vent", capo: 3 })
    expect(updated.json).toMatchObject({ id: created.json.id, title: "Grand vent", capo: 3, createdAt: created.json.createdAt })
    expect((await axel.call("GET", "/api/songs")).json).toEqual([updated.json])
    expect((await axel.call("DELETE", path)).status).toBe(204)
    expect((await axel.call("GET", "/api/songs")).json).toEqual([])
    expect((await axel.call("DELETE", path)).status).toBe(404)
  })

  it("are refused when incomplete", async () => {
    for (const bad of [{ title: "" }, { content: "" }, { capo: 13 }, { capo: 1.5 }])
      expect((await axel.call("POST", "/api/songs", { ...SONG, ...bad })).status, JSON.stringify(bad)).toBe(400)
  })

  it("stay invisible to other accounts", async () => {
    const path = `/api/songs/${(await axel.call("POST", "/api/songs", SONG)).json.id}`
    expect((await camille.call("GET", "/api/songs")).json).toEqual([])
    expect((await camille.call("GET", "/api/backup")).json.songs).toEqual([])
    expect((await camille.call("PUT", path, SONG)).status).toBe(404)
    expect((await camille.call("DELETE", path)).status).toBe(404)
    expect((await axel.call("GET", "/api/songs")).json).toHaveLength(1)
  })
})

describe("backup", () => {
  it("restores the songs, once", async () => {
    await axel.call("POST", "/api/songs", SONG)
    await axel.call("POST", "/api/songs", { ...SONG, title: "Autre" })
    const backup = (await axel.call("GET", "/api/backup")).json
    expect((await axel.call("POST", "/api/backup", backup)).json).toEqual({ added: 0, skipped: 2 })
    expect((await camille.call("POST", "/api/backup", backup)).json).toEqual({ added: 2, skipped: 0 })
    expect((await camille.call("GET", "/api/songs")).json).toHaveLength(2)
    expect((await axel.call("POST", "/api/backup", { ...backup, format: "other" })).status).toBe(400)
  })
})

describe("import from a link", () => {
  const importUrl = (url: string) => axel.call("POST", "/api/songs/import-url", { url })

  it("reads an Ultimate Guitar page without saving it", async () => {
    const { json, status } = await importUrl(`${SONG_URL}?utm_source=share`)
    expect(status).toBe(200)
    expect(json).toEqual({
      title: "Petit vent",
      artist: "Les Éoliennes",
      content: [
        "[Intro]",
        "[Bm]  [A]    x4",
        "",
        "[Verse 1]",
        "[Bm]Un petit vent [A]d'été",
        'Souff[F#m7]le "doucement" & vite',
        "",
        "  [Bm]",
        "e|--2--3--|",
        "B|--3-----|"
      ].join("\n"),
      capo: 2,
      tuning: "Drop D (D A D G B E)",
      sourceUrl: SONG_URL
    })
    expect((await axel.call("GET", "/api/songs")).json).toEqual([])
  })

  it("reads a page of La Boîte à chansons", async () => {
    site = () => new Response(boiteAChansonsPage())
    expect((await importUrl(BOITE_URL)).json).toEqual({
      title: "L'orage (d'été)",
      artist: "Les Éoliennes",
      content: ["Intro :[Em] [Bb]", "", "[Em]Le ciel gron[G]de", "sans accord & sans bruit", "", "[Refrain]", "[D]Encore"].join("\n"),
      capo: 4,
      tuning: "",
      sourceUrl: BOITE_URL
    })
    for (const [capo, fret] of [
      ["", 0],
      ["Capo IX", 9],
      ["Capo 2", 2]
    ] as const) {
      site = () => new Response(boiteAChansonsPage({ capo, tuning: "Accordage : D–A–D–G–B–E (Drop D)" }))
      expect((await importUrl(BOITE_URL)).json, capo).toMatchObject({ capo: fret, tuning: "D–A–D–G–B–E (Drop D)" })
    }
    site = () => new Response("<html><title>Accueil</title></html>")
    expect((await importUrl(BOITE_URL)).json.code).toBe("noSongFound")
  })

  it("reads the other languages of La Boîte à chansons as the same song", async () => {
    site = () => new Response(boiteAChansonsPage({ subtitle: "Lyrics and chords", tuning: "Tuning: D–A–D–G–B–E (Drop D)" }))
    const { json } = await importUrl(BOITE_URL.replace("/partitions/", "/en/partitions/"))
    expect(json).toMatchObject({
      title: "L'orage (d'été)",
      artist: "Les Éoliennes",
      tuning: "D–A–D–G–B–E (Drop D)",
      sourceUrl: BOITE_URL
    })
    expect(fetched).toEqual([BOITE_URL])
  })

  it("leaves capo and tuning out when the page has none", async () => {
    site = () => new Response(ultimateGuitarPage({ meta: [] }))
    expect((await importUrl(SONG_URL)).json).toMatchObject({ capo: 0, tuning: "" })
  })

  it("never downloads from anywhere but the supported sites", async () => {
    for (const url of [
      "http://127.0.0.1/",
      "https://example.com/tab",
      "https://evil-ultimate-guitar.com/",
      "https://ultimate-guitar.com.evil.test/",
      "https://tabs.ultimate-guitar.com:8443/"
    ])
      expect((await importUrl(url)).json.code, url).toBe("siteNotSupported")
    for (const url of ["wicked game", "file:///etc/passwd", ""]) expect((await importUrl(url)).json.code, url).toBe("invalidLink")
    expect(fetched).toEqual([])
    site = () => new Response(null, { status: 302, headers: { location: "http://192.168.1.1/admin" } })
    expect((await importUrl(SONG_URL)).json.code).toBe("siteNotSupported")
    expect(fetched).toEqual([SONG_URL])
  })

  it("follows redirects, within reason", async () => {
    site = (url) => (url === SONG_URL ? new Response(ultimateGuitarPage()) : Response.redirect(SONG_URL, 301))
    expect((await importUrl("http://tabs.ultimate-guitar.com/tab/1")).json.sourceUrl).toBe(SONG_URL)
    site = () => Response.redirect(SONG_URL, 302)
    expect((await importUrl(SONG_URL)).json.code).toBe("tooManyRedirects")
  })

  it("explains what went wrong", async () => {
    site = () => new Response("no", { status: 403 })
    expect((await importUrl(SONG_URL)).json).toMatchObject({ code: "siteError", detail: "403" })
    site = () => new Response("<html>rien</html>")
    expect((await importUrl(SONG_URL)).json.code).toBe("noSongFound")
    site = () => new Response(ultimateGuitarPage({ content: "" }))
    expect((await importUrl(SONG_URL)).json.code).toBe("noSongFound")
    site = () => new Response("x".repeat(5_000_001))
    expect((await importUrl(SONG_URL)).json.code).toBe("pageTooLarge")
    site = () => Promise.reject(new TypeError("fetch failed"))
    expect((await importUrl(SONG_URL)).json.code).toBe("siteUnreachable")
  })
})
