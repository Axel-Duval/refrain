import type { Song } from "./songs.ts"

export const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[’']/g, " ")
    .toLowerCase()

type Searchable = Pick<Song, "title" | "artist" | "content">

// Songs holding every word of the query, those matching by title or artist before those matching by their lyrics.
export const searchSongs = <S extends Searchable>(songs: ReadonlyArray<S>, query: string): ReadonlyArray<S> => {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return songs
  const has = (text: string) => words.every((word) => text.includes(word))
  const byName: Array<S> = []
  const byLyrics: Array<S> = []
  for (const song of songs) {
    const name = normalize(`${song.title} ${song.artist}`)
    if (has(name)) byName.push(song)
    // Chords are cut out: they can split a word in two.
    else if (has(`${name} ${normalize(song.content.replace(/\[[^\][]*\]/g, ""))}`)) byLyrics.push(song)
  }
  return [...byName, ...byLyrics]
}

// The capo positions found in the songs, 0 (no capo) first.
export const caposOf = (songs: ReadonlyArray<Pick<Song, "capo">>): ReadonlyArray<number> =>
  [...new Set(songs.map((song) => song.capo))].sort((a, b) => a - b)

const compare = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base", numeric: true })

export const SORTS = ["title", "artist", "recent"] as const
export type Sort = (typeof SORTS)[number]

export const sortSongs = <S extends Pick<Song, "title" | "artist" | "createdAt">>(songs: ReadonlyArray<S>, sort: Sort): ReadonlyArray<S> =>
  [...songs].sort((a, b) =>
    sort === "recent"
      ? b.createdAt.localeCompare(a.createdAt)
      : (sort === "artist" ? compare(a.artist, b.artist) : 0) || compare(a.title, b.title) || compare(a.artist, b.artist)
  )
