import { describe, expect, it } from "vitest"
import { caposOf, searchSongs, sortSongs } from "./search.ts"

const song = (title: string, artist: string, content = "", createdAt = "") => ({ title, artist, content, createdAt })
const songs = [
  song("Été 90", "Zoé", "[Am]Le so[G]leil brille", "2"),
  song("L'orage", "Élise", "rien", "3"),
  song("Soleil", "Bruno", "rien", "1")
]
const titles = (list: ReadonlyArray<{ title: string }>) => list.map((item) => item.title)

describe("searchSongs", () => {
  it("ignores case, accents and apostrophes, over title and artist together", () => {
    expect(titles(searchSongs(songs, "ete zoe"))).toEqual(["Été 90"])
    expect(titles(searchSongs(songs, "l’orage"))).toEqual(["L'orage"])
    expect(searchSongs(songs, "  ")).toBe(songs)
  })
  it("finds lyrics cut by a chord, after the songs matching by name", () => {
    expect(titles(searchSongs(songs, "soleil"))).toEqual(["Soleil", "Été 90"])
  })
})

describe("caposOf", () => {
  it("lists each position once, in fret order", () => {
    expect(caposOf([{ capo: 10 }, { capo: 2 }, { capo: 0 }, { capo: 2 }])).toEqual([0, 2, 10])
  })
})

describe("sortSongs", () => {
  it("sorts by title, artist or date added", () => {
    expect(titles(sortSongs(songs, "title"))).toEqual(["Été 90", "L'orage", "Soleil"])
    expect(titles(sortSongs(songs, "artist"))).toEqual(["Soleil", "L'orage", "Été 90"])
    expect(titles(sortSongs(songs, "recent"))).toEqual(["L'orage", "Été 90", "Soleil"])
  })
})
