import { readChord } from "./chords.ts"
import { CHORD_SHAPES } from "./chordShapes.ts"

// How to hold a chord, from the low E string to the high one.
export interface Fingering {
  // Fret of each string counted from `firstFret`, 0 when it rings open, null when it is not played.
  readonly frets: ReadonlyArray<number | null>
  // 1 (index) to 4 (little finger), 0 for none. The same finger on several strings is a barre.
  readonly fingers: ReadonlyArray<number>
  readonly firstFret: number
}

export interface Fingerings {
  // The usual one first.
  readonly shapes: ReadonlyArray<Fingering>
  // The shapes are those of the chord without its bass note: no shape is known with it.
  readonly withoutBass: boolean
}

// The many ways to write a quality, brought to the one of the shapes.
const SPELLINGS: ReadonlyArray<readonly [RegExp, string]> = [
  [/[(),]/g, ""],
  [/^(?:M|ma(?!j))(?=\d|$)/, "maj"],
  [/^(?:min|mi)/, "m"],
  [/^-(?!5|9)/, "m"],
  [/^m-(?=5|9)/, "mb"],
  [/Δ7?/, "maj7"],
  [/ø7?/, "m7b5"],
  [/°/, "dim"],
  [/^mM(?=\d)/, "mmaj"],
  [/^7(?:M|maj)$/, "maj7"],
  [/-(?=5|9)/g, "b"],
  [/\+(?=9|11)/g, "#"],
  [/^(?:7\+5?|7#5|7aug|\+7|7alt5|aug7)$/, "aug7"],
  [/^(?:9#5|9\+5?|\+9)$/, "aug9"],
  [/^maj7\+5?$/, "maj7#5"],
  [/^\+5?$/, "aug"],
  [/^maj$/, ""],
  [/^(m?)(?:6\/9|6add9)$/, "$169"],
  [/^7\/9$/, "9"],
  [/sus$/, "sus4"],
  [/^4$/, "sus4"],
  [/^2$/, "sus2"],
  [/^(m?)add2$/, "$1add9"],
  [/^no3$/, "5"]
]

const read = (shape: string): Fingering => {
  const [frets = "", fingers = "", firstFret = "1"] = shape.split(":")
  return {
    frets: [...frets].map((fret) => (fret === "x" ? null : Number(fret))),
    fingers: [...fingers].map(Number),
    firstFret: Number(firstFret)
  }
}

const shapesOf = (key: string, root: number): ReadonlyArray<Fingering> =>
  (Object.hasOwn(CHORD_SHAPES, key) ? CHORD_SHAPES[key]! : "").split("|")[root]?.split(" ").filter(Boolean).map(read) ?? []

export const fingeringsOf = (name: string): Fingerings => {
  const chord = readChord(name)
  if (chord === null) return { shapes: [], withoutBass: false }
  const { bass, root } = chord
  const quality = SPELLINGS.reduce((text, [pattern, spelling]) => text.replace(pattern, spelling), chord.quality)
  if (bass !== null && bass !== root) {
    const shapes = shapesOf(`${quality}/${(bass - root + 12) % 12}`, root)
    if (shapes.length > 0) return { shapes, withoutBass: false }
  }
  const shapes = shapesOf(quality, root)
  return { shapes, withoutBass: shapes.length > 0 && bass !== null && bass !== root }
}
