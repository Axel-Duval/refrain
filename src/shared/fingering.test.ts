import { describe, expect, it } from "vitest"
import { CHORD_SHAPES } from "./chordShapes.ts"
import { fingeringsOf } from "./fingering.ts"

// As guitarists write them, with real fret numbers: x24442.
const written = (name: string) =>
  fingeringsOf(name).shapes.map(({ firstFret, frets }) =>
    frets.map((fret) => (fret === null ? "x" : fret === 0 ? 0 : fret + firstFret - 1)).join("")
  )

describe("fingeringsOf", () => {
  it("gives the usual shape first", () => {
    const usual = {
      C: "x32010",
      D: "xx0232",
      E: "022100",
      F: "133211",
      G: "320003",
      A: "x02220",
      B: "x24442",
      Am: "x02210",
      Bm: "x24432",
      Cm: "x35543",
      "F#m": "244222",
      Gm: "355333",
      "C#m": "x46654",
      B7: "x21202",
      Cmaj7: "x32000",
      E5: "022xxx",
      "D/F#": "200232",
      "G/B": "x20033"
    }
    for (const [name, shape] of Object.entries(usual)) expect(written(name)[0], name).toBe(shape)
  })
  it("reads the other spellings of a chord", () => {
    for (const [name, same] of [
      ["Bbm", "A#m"],
      ["CM7", "Cmaj7"],
      ["C7M", "Cmaj7"],
      ["CΔ", "Cmaj7"],
      ["Cmin7", "Cm7"],
      ["C-7", "Cm7"],
      ["Bm7(b5)", "Bm7b5"],
      ["Bø", "Bm7b5"],
      ["Bm7-5", "Bm7b5"],
      ["C+", "Caug"],
      ["C7#5", "Caug7"],
      ["C°7", "Cdim7"],
      ["Csus", "Csus4"],
      ["C6/9", "C69"],
      ["Cm(maj7)", "Cmmaj7"],
      ["Am*", "Am"],
      ["C/C", "C"],
      ["Cmaj", "C"],
      ["Gma7", "Gmaj7"],
      ["Cadd2", "Cadd9"]
    ] as const) {
      expect(written(name).length, name).toBeGreaterThan(0)
      expect(written(name), name).toEqual(written(same))
    }
  })
  it("falls back to the chord without its bass, and to nothing for an unknown chord", () => {
    expect(fingeringsOf("Bm7/E")).toEqual({ shapes: fingeringsOf("Bm7").shapes, withoutBass: true })
    for (const name of ["N.C.", "C7add4no5", "hello"]) expect(fingeringsOf(name).shapes, name).toEqual([])
  })
  it("only holds shapes that six strings and four fingers can play", () => {
    for (const shape of Object.values(CHORD_SHAPES)
      .flatMap((roots) => roots.split(/[| ]/))
      .filter(Boolean))
      expect(shape).toMatch(/^[x0-5]{6}:[0-4]{6}(:\d+)?$/)
  })
})
