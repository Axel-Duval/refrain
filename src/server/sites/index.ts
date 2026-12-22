import { frenchAddress, readBoiteAChansons } from "./boiteAChansons.ts"
import { readUltimateGuitar } from "./ultimateGuitar.ts"

export interface SongPage {
  readonly title: string
  readonly artist: string
  readonly content: string
  readonly capo: number
  readonly tuning: string
}

export interface Site {
  readonly domain: string
  // The one address to use for a song that has several.
  readonly canonical?: (url: URL) => URL
  // The song of a page, null when the page has none that can be read.
  readonly read: (html: string) => SongPage | null
}

// The sites songs can be imported from. The server downloads from these domains only: a link cannot make it reach
// anything else, its own network included.
const SITES: ReadonlyArray<Site> = [
  { domain: "ultimate-guitar.com", read: readUltimateGuitar },
  { domain: "boiteachansons.net", read: readBoiteAChansons, canonical: frenchAddress }
]

export const siteOf = (url: URL): Site | undefined =>
  url.protocol === "https:" && url.port === ""
    ? SITES.find(({ domain }) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))
    : undefined
