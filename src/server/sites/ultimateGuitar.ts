import { Option, Schema } from "effect"
import { decodeHTML } from "entities"
import type { AnnotatedLine } from "../../shared/songText.ts"
import { inlineChords } from "../../shared/songText.ts"
import type { SongPage } from "./index.ts"

// The page carries its data as JSON in an attribute; this is the part that describes the song.
const Page = Schema.fromJsonString(
  Schema.Struct({
    store: Schema.Struct({
      page: Schema.Struct({
        data: Schema.Struct({
          tab: Schema.Struct({ song_name: Schema.String, artist_name: Schema.String }),
          tab_view: Schema.Struct({
            wiki_tab: Schema.Struct({ content: Schema.String }),
            // An empty array when the page has none.
            meta: Schema.optional(Schema.Unknown)
          })
        })
      })
    })
  })
)

const Meta = Schema.Struct({
  capo: Schema.optional(Schema.Unknown),
  tuning: Schema.optional(Schema.Struct({ name: Schema.String, value: Schema.String }))
})

const annotate = (line: string): AnnotatedLine => {
  const chords: Array<{ column: number; name: string }> = []
  let text = ""
  let start = 0
  for (const match of line.matchAll(/\[ch\](.*?)\[\/ch\]/g)) {
    text += line.slice(start, match.index)
    const name = match[1]!.trim()
    if (name !== "") chords.push({ column: text.length, name })
    text += name
    start = match.index + match[0].length
  }
  return { text: text + line.slice(start), chords }
}

export const readUltimateGuitar = (html: string): SongPage | null => {
  const data = /class="js-store"[^>]*\sdata-content="([^"]*)"/.exec(html)?.[1]
  if (data === undefined) return null
  const page = Option.getOrNull(Schema.decodeUnknownOption(Page)(decodeHTML(data)))
  if (page === null) return null
  const { tab, tab_view } = page.store.page.data
  const lines = tab_view.wiki_tab.content.replace(/\[\/?tab\]/g, "").split(/\r?\n/)
  const meta = Option.getOrNull(Schema.decodeUnknownOption(Meta)(tab_view.meta))
  const capo = Number(meta?.capo ?? 0)
  const tuning = meta?.tuning
  return {
    title: tab.song_name,
    artist: tab.artist_name,
    content: inlineChords(lines.map(annotate)),
    capo: Number.isInteger(capo) && capo >= 0 && capo <= 12 ? capo : 0,
    tuning: tuning === undefined || tuning.value === "E A D G B E" ? "" : `${tuning.name} (${tuning.value})`
  }
}
