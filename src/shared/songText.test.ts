import { describe, expect, it } from "vitest"
import { transposer } from "./chords.ts"
import { chordsOf, convertPastedText, inColumns, parseSong } from "./songText.ts"

describe("parseSong", () => {
  it("tells sections, lyrics, lines of chords and blank lines apart", () => {
    expect(parseSong("[Couplet 1]\n[Bm]Le vent se [A]lève\n\n[Bm]  [A] x4")).toEqual([
      { kind: "section", text: "Couplet 1" },
      {
        kind: "lyrics",
        segments: [
          { chord: "Bm", text: "Le vent se " },
          { chord: "A", text: "lève" }
        ]
      },
      { kind: "empty" },
      {
        kind: "chords",
        segments: [
          { chord: "Bm", text: "  " },
          { chord: "A", text: " x4" }
        ]
      }
    ])
  })
  it("splits a section title from the chords beside it", () => {
    for (const text of ["[Intro] [Em]  [A]", "Intro : [Em]  [A]"])
      expect(
        parseSong(text).map((line) => line.kind),
        text
      ).toEqual(["section", "chords"])
  })
  it("keeps the chords above a tablature with it", () => {
    expect(parseSong("   [Am]   [G]\ne|--0-----3---|\nB|--1-----0---|").map((line) => line.kind)).toEqual(["tab", "tab", "tab"])
  })
  it("does not take dashes or bars in lyrics for a tablature", () => {
    expect(parseSong("Oh - oh -- oh | encore").map((line) => line.kind)).toEqual(["lyrics"])
  })
})

describe("inColumns", () => {
  it("holds every chord at its column whatever the length of its new name", () => {
    const line = parseSong(" [Bm]   [A]   [E]\ne|---------|")[0]!
    if (!("segments" in line)) throw new Error("no segments")
    expect(inColumns(line.segments, (chord) => chord)).toBe(" Bm   A   E")
    expect(inColumns(line.segments, transposer(chordsOf([line]), 2))).toBe(" C#m  B   F#")
    expect(inColumns(line.segments, () => "X")).toBe(" X    X   X")
  })
})

describe("convertPastedText", () => {
  it("moves the chords into the lyrics, at the letter they are above", () => {
    expect(convertPastedText("Bm          A\nLe vent se lève\nsans accord")).toBe("[Bm]Le vent se l[A]ève\nsans accord")
  })
  it("reaches past the end of a short line, and keeps repeats", () => {
    expect(convertPastedText("Am      G  x2\nOh")).toBe("[Am]Oh      [G]  (x2)")
  })
  it("leaves chords alone when no lyrics follow", () => {
    expect(convertPastedText("Intro : Em  A\n\nEm  G\n\nEm   G\nBonjour")).toBe("Intro : [Em]  [A]\n\n[Em]  [G]\n\n[Em]Bonjo[G]ur")
  })
  it("does not touch lyrics, even starting with a word that is also a chord", () => {
    const text = "A la claire fontaine\nM'en allant promener"
    expect(convertPastedText(text)).toBe(text)
    expect(convertPastedText("[Bm]Déjà [A]converti")).toBe("[Bm]Déjà [A]converti")
  })
})
