import { Context, Effect, Layer } from "effect"
import { FetchHttpClient } from "effect/http"
import { errorFields, ImportFailed } from "../shared/errors.ts"
import type { ErrorCode } from "../shared/errors.ts"
import { SongInput } from "../shared/songs.ts"
import { siteOf } from "./sites/index.ts"
import type { Site } from "./sites/index.ts"

const MAX_PAGE_BYTES = 5_000_000
const TIMEOUT_MS = 15_000
const MAX_REDIRECTS = 5
const USER_AGENT = "Mozilla/5.0 (compatible; Refrain/1.0; +https://github.com/Axel-Duval/refrain)"

const failed = (code: ErrorCode, detail?: string) => new ImportFailed(errorFields(code, detail))

const readLimited = async (response: Response): Promise<Uint8Array> => {
  const chunks: Array<Uint8Array> = []
  let size = 0
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength
    // Leaving the loop cancels the download.
    if (size > MAX_PAGE_BYTES) throw failed("pageTooLarge")
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

// Redirects are followed by hand so that every hop stays on a supported site.
const download = async (fetch: typeof globalThis.fetch, start: URL, signal: AbortSignal) => {
  let url = siteOf(start)?.canonical?.(start) ?? start
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const site: Site | undefined = siteOf(url)
    if (site === undefined) throw failed("siteNotSupported")
    const response = await fetch(url.href, {
      headers: { accept: "text/html", "accept-language": "fr-FR,fr;q=0.9,en;q=0.6", "user-agent": USER_AGENT },
      redirect: "manual",
      signal
    })
    const location = response.headers.get("location")
    if (response.status >= 300 && response.status < 400 && location !== null) {
      await response.body?.cancel()
      url = new URL(location, url)
      continue
    }
    if (!response.ok) {
      await response.body?.cancel()
      throw failed("siteError", String(response.status))
    }
    return { html: new TextDecoder().decode(await readLimited(response)), site, url }
  }
  throw failed("tooManyRedirects")
}

const parseLink = (input: string): URL | null => {
  if (!URL.canParse(input.trim())) return null
  const url = new URL(input.trim())
  if (url.protocol === "http:") url.protocol = "https:"
  return url.protocol === "https:" ? url : null
}

export class SongImport extends Context.Service<
  SongImport,
  {
    fromUrl(url: string): Effect.Effect<SongInput, ImportFailed>
  }
>()("refrain/server/SongImport") {
  static readonly layer = Layer.effect(
    SongImport,
    Effect.gen(function* () {
      const fetch = yield* FetchHttpClient.Fetch

      const fromUrl = Effect.fn("SongImport.fromUrl")(function* (input: string) {
        const start = parseLink(input)
        if (start === null) return yield* failed("invalidLink")
        const { html, site, url } = yield* Effect.tryPromise({
          try: (signal) => download(fetch, start, AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])),
          catch: (error) =>
            error instanceof ImportFailed
              ? error
              : failed(error instanceof Error && error.name === "TimeoutError" ? "siteTimeout" : "siteUnreachable")
        })
        const song = site.read(html)
        if (song === null || song.title.trim() === "" || song.content.trim() === "") return yield* failed("noSongFound")
        return new SongInput({
          title: song.title.trim().slice(0, 200),
          artist: song.artist.trim().slice(0, 200),
          content: song.content.slice(0, 100_000),
          capo: song.capo,
          tuning: song.tuning.slice(0, 60),
          // Without tracking parameters, so the same song is recognized when it is added twice.
          sourceUrl: `${url.origin}${url.pathname}`.slice(0, 2000)
        })
      })

      return SongImport.of({ fromUrl })
    })
  )
}
