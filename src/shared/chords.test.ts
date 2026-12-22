import { describe, expect, it } from "vitest"
import { isChord, transposer } from "./chords.ts"

describe("isChord", () => {
  it("accepts the usual spellings", () => {
    for (const name of ["A", "Bm", "F#m7", "Bbmaj7", "C/G", "Dsus4", "Cadd9", "G7(b9)", "E7#9", "C6/9", "Am7/F#", "Bdim", "D*", "N.C."])
      expect(isChord(name), name).toBe(true)
  })
  it("refuses words and section titles", () => {
    for (const name of ["Verse", "Couplet 1", "Intro", "Amour", "Hey", "Bridge", "Chorus", "", "x4", "Do"])
      expect(isChord(name), name).toBe(false)
  })
})

describe("transposer", () => {
  const all = (chords: ReadonlyArray<string>, semitones: number) => chords.map(transposer(chords, semitones))
  it("leaves the chords as written when nothing moves", () => {
    expect(all(["A#", "Bb"], 0)).toEqual(["A#", "Bb"])
    expect(all(["A#", "Bb"], 12)).toEqual(["A#", "Bb"])
  })
  it("moves roots and basses, and keeps the quality", () => {
    expect(all(["Bm", "A", "E"], 2)).toEqual(["C#m", "B", "F#"])
    expect(all(["G", "D/F#", "Em7", "Cadd9"], -2)).toEqual(["F", "C/E", "Dm7", "Bbadd9"])
    expect(all(["N.C.", "D*"], 2)).toEqual(["N.C.", "E*"])
  })
  it("spells the accidentals of the new key", () => {
    expect(all(["Bm", "A", "D"], 1)).toEqual(["Cm", "Bb", "Eb"])
    expect(all(["D", "G", "A"], 2)).toEqual(["E", "A", "B"])
    expect(all(["Cmaj7", "F"], 1)).toEqual(["Dbmaj7", "Gb"])
  })
})
