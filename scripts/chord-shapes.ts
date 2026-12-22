// Generates src/shared/chordShapes.ts from the guitar.json of https://github.com/tombatossals/chords-db (MIT):
//   npm pack @tombatossals/chords-db && tar xzf tombatossals-chords-db-*.tgz
//   node scripts/chord-shapes.ts package/lib/guitar.json
// Some shapes of that database are wrong, so only those whose notes are the notes of the chord are kept.
import { readFileSync, writeFileSync } from "node:fs"

interface Position {
  readonly frets: ReadonlyArray<number>
  readonly fingers: ReadonlyArray<number>
  readonly baseFret: number
}
interface Database {
  readonly chords: Record<
    string,
    ReadonlyArray<{ readonly key: string; readonly suffix: string; readonly positions: ReadonlyArray<Position> }>
  >
}

const FIFTH = 7
// Semitones above the root, then those a guitarist may leave out besides the fifth.
const NOTES: Record<string, readonly [string, string?]> = {
  "": ["0 4 7"],
  m: ["0 3 7"],
  dim: ["0 3 6"],
  dim7: ["0 3 6 9"],
  sus2: ["0 2 7"],
  sus4: ["0 5 7"],
  "7sus4": ["0 5 7 10"],
  aug: ["0 4 8"],
  "6": ["0 4 7 9"],
  "69": ["0 2 4 7 9"],
  "7": ["0 4 7 10"],
  "7b5": ["0 4 6 10"],
  aug7: ["0 4 8 10"],
  "9": ["0 2 4 7 10"],
  "9b5": ["0 2 4 6 10"],
  aug9: ["0 2 4 8 10"],
  "7b9": ["0 1 4 7 10"],
  "7#9": ["0 3 4 7 10"],
  "11": ["0 2 4 5 7 10", "2 4"],
  "9#11": ["0 2 4 6 7 10", "2"],
  "13": ["0 2 4 5 7 9 10", "2 5"],
  maj7: ["0 4 7 11"],
  maj7b5: ["0 4 6 11"],
  "maj7#5": ["0 4 8 11"],
  maj9: ["0 2 4 7 11"],
  maj11: ["0 2 4 5 7 11", "2 4"],
  maj13: ["0 2 4 5 7 9 11", "2 5"],
  m6: ["0 3 7 9"],
  m69: ["0 2 3 7 9"],
  m7: ["0 3 7 10"],
  m7b5: ["0 3 6 10"],
  m9: ["0 2 3 7 10"],
  m11: ["0 2 3 5 7 10", "2"],
  mmaj7: ["0 3 7 11"],
  mmaj7b5: ["0 3 6 11"],
  mmaj9: ["0 2 3 7 11"],
  mmaj11: ["0 2 3 5 7 11", "2"],
  add9: ["0 2 4 7"],
  madd9: ["0 2 3 7"]
}
const NATURALS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const OPEN_STRINGS = [4, 9, 2, 7, 11, 4]

// The barre shapes every guitarist knows, and the roots (from C) usually played with open strings instead. Elsewhere the lowest
// barre comes first: Cm is x35543 before x31013.
const BARRES: Record<string, { readonly shapes: ReadonlyArray<string>; readonly open: ReadonlyArray<number> }> = {
  "": { shapes: ["133211", "x13331"], open: [0, 2, 4, 7, 9] },
  m: { shapes: ["133111", "x13321"], open: [2, 4, 9] },
  "7": { shapes: ["131211", "x13131"], open: [0, 2, 4, 7, 9, 11] },
  m7: { shapes: ["131111", "x13121"], open: [2, 4, 9] },
  maj7: { shapes: ["132211", "x13231"], open: [0, 2, 4, 5, 7, 9] }
}

const pitchOf = (note: string) => (NATURALS[note[0]!]! + (note.endsWith("#") ? 1 : note.endsWith("b") ? 11 : 0)) % 12
const numbers = (list = "") => list.split(" ").filter(Boolean).map(Number)

const { chords } = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as Database
const shapes: Record<string, Array<string>> = {}
let dropped = 0

const write = ({ baseFret, fingers, frets }: Position) =>
  `${frets.map((fret) => (fret < 0 ? "x" : fret)).join("")}:${fingers.join("")}${baseFret > 1 ? `:${baseFret}` : ""}`

// The database often lets the strings below the root ring. The usual shape mutes them: B is x24442, not 224442.
const fromBass = (position: Position, bass: number): Position => {
  const first = position.frets.findIndex((fret, string) => fret >= 0 && noteOf(position, string) === bass)
  return {
    ...position,
    frets: position.frets.map((fret, string) => (string < first ? -1 : fret)),
    fingers: position.fingers.map((finger, string) => (string < first ? 0 : finger))
  }
}

const noteOf = ({ baseFret, frets }: Position, string: number) =>
  (OPEN_STRINGS[string]! + (frets[string] === 0 ? 0 : frets[string]! + baseFret - 1)) % 12

const usualFirst = (positions: ReadonlyArray<Position>, quality: string, root: number): ReadonlyArray<Position> => {
  const barres = BARRES[quality]
  if (barres === undefined || barres.open.includes(root)) return positions
  const lowest = ({ baseFret, frets }: Position) => Math.min(...frets.filter((fret) => fret >= 0)) + baseFret - 1
  const isBarre = (position: Position) => {
    const { baseFret, frets } = position
    const moved = frets.map((fret) => (fret < 0 ? "x" : fret + baseFret - lowest(position))).join("")
    return !frets.includes(0) && barres.shapes.includes(moved)
  }
  const usual = positions.filter(isBarre).sort((a, b) => lowest(a) - lowest(b))[0]
  return usual === undefined ? positions : [usual, ...positions.filter((position) => position !== usual)]
}

const playable = ({ fingers, frets }: Position) =>
  frets.every((fret, string) => fret > 0 === fingers[string]! > 0) &&
  frets.every((fret, string) => fret <= 0 || frets.every((other, index) => fingers[index] !== fingers[string] || other === fret))

for (const chord of Object.values(chords).flat()) {
  const [suffix = "", bassName] = chord.suffix.split("/")
  const quality = suffix === "major" ? "" : suffix === "minor" ? "m" : suffix
  const notes = NOTES[quality]
  if (notes === undefined) continue
  const root = pitchOf(chord.key.replace("sharp", "#"))
  const bass = bassName === undefined ? 0 : (pitchOf(bassName) - root + 12) % 12
  const wanted = numbers(notes[0])
  const optional = [FIFTH, ...numbers(notes[1])]
  const right = chord.positions
    .map((position) => fromBass(position, (root + bass) % 12))
    .filter((position) => {
      const played = position.frets.flatMap((fret, string) => (fret < 0 ? [] : [(noteOf(position, string) - root + 12) % 12]))
      return (
        playable(position) &&
        played.length >= 4 &&
        played[0] === bass &&
        played.every((note) => note === bass || wanted.includes(note)) &&
        wanted.every((note) => played.includes(note) || optional.includes(note))
      )
    })
  const written = new Set((bassName === undefined ? usualFirst(right, quality, root) : right).map(write))
  dropped += chord.positions.length - written.size
  const key = bassName === undefined ? quality : `${quality}/${bass}`
  shapes[key] ??= Array.from({ length: 12 }, () => "")
  shapes[key][root] = [...written].join(" ")
}

// Power chords are not in the database. The root is on the low E or on the A string.
shapes["5"] = Array.from({ length: 12 }, (_, root) =>
  [0, 1]
    .map((string) => ({ string, fret: (root - OPEN_STRINGS[string]! + 12) % 12 }))
    .sort((a, b) => a.fret - b.fret)
    .map(({ fret, string }) => {
      const pad = (values: ReadonlyArray<number>, rest: number) => [
        ...Array<number>(string).fill(rest),
        ...values,
        ...Array<number>(3 - string).fill(rest)
      ]
      return fret === 0
        ? write({ frets: pad([0, 2, 2], -1), fingers: pad([0, 1, 1], 0), baseFret: 1 })
        : write({ frets: pad([1, 3, 3], -1), fingers: pad([1, 3, 4], 0), baseFret: fret })
    })
    .join(" ")
)

const lines = Object.entries(shapes).map(([key, roots]) => `  ${JSON.stringify(key)}: ${JSON.stringify(roots.join("|"))}`)
writeFileSync(
  new URL("../src/shared/chordShapes.ts", import.meta.url),
  `// Generated by scripts/chord-shapes.ts, do not edit. Data from https://github.com/tombatossals/chords-db
// MIT License, Copyright (c) David Rubert.
//
// By quality ("m7") or quality and bass ("m/3", in semitones above the root), the shapes of the twelve roots from C, separated
// by "|". A shape is frets:fingers[:first fret], from the low E string: "x02210:002310".
export const CHORD_SHAPES: Readonly<Record<string, string>> = {
${lines.join(",\n")}
}
`
)
console.log(`${Object.values(shapes).flat().join(" ").split(" ").filter(Boolean).length} shapes kept, ${dropped} dropped`)
for (const [key, roots] of Object.entries(shapes))
  if (!key.includes("/") && roots.includes(""))
    console.log(`no shape: ${key || "major"} on ${roots.flatMap((s, i) => (s === "" ? [i] : [])).join(" ")}`)
