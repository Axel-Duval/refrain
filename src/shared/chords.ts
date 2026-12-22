// Chord names: recognizing and transposing them. Free of dependencies, the web app bundles it.

const QUALITY = "(?:maj|min|mi|ma|m|M|dim|aug|sus|add|alt|no|omit|Δ|°|ø|\\+|-|\\d|[#b](?=\\d)|[(),])*"
const CHORD = new RegExp(`^([A-G][#b]?)(${QUALITY}(?:/\\d+)?)(?:/([A-G][#b]?))?(\\**)$`)
const NO_CHORD = /^N\.?C\.?$/i

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
const NATURALS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

// Keys written with flats, by the pitch of their tonic.
const FLAT_MAJORS = new Set([1, 3, 5, 8, 10])
const FLAT_MINORS = new Set([0, 2, 3, 5, 7, 10])

const pitchOf = (note: string): number => {
  const accidental = note[1] === "#" ? 1 : note[1] === "b" ? -1 : 0
  return (NATURALS[note[0]!]! + accidental + 12) % 12
}

export const isChord = (name: string): boolean => CHORD.test(name) || NO_CHORD.test(name)

export interface ChordName {
  // Semitones above C.
  readonly root: number
  // As written after the root: "m7", "sus4"...
  readonly quality: string
  readonly bass: number | null
}

// The parts of a chord name, or null for "N.C." and anything that is not a chord.
export const readChord = (name: string): ChordName | null => {
  const match = CHORD.exec(name)
  if (match === null) return null
  const [, root = "", quality = "", bass] = match
  return { root: pitchOf(root), quality, bass: bass === undefined ? null : pitchOf(bass) }
}

export type Transpose = (chord: string) => string

// How to rename the chords of a song moved by `semitones`. Its first chord stands for the key, which decides between
// sharps and flats: Bm up one is Cm with Eb, not D#.
export const transposer = (chords: ReadonlyArray<string>, semitones: number): Transpose => {
  const shift = ((semitones % 12) + 12) % 12
  if (shift === 0) return (chord) => chord
  const first = chords.map((chord) => CHORD.exec(chord)).find((match) => match !== null)
  const minor = first !== undefined && /^(?:m(?!aj|a)|min|mi|-)/.test(first[2]!)
  const tonic = first === undefined ? 0 : (pitchOf(first[1]!) + shift) % 12
  const names = (minor ? FLAT_MINORS : FLAT_MAJORS).has(tonic) ? FLATS : SHARPS
  const move = (note: string) => names[(pitchOf(note) + shift) % 12]!
  return (chord) => {
    const match = CHORD.exec(chord)
    if (match === null) return chord
    const [, root = "", quality = "", bass, mark = ""] = match
    return `${move(root)}${quality}${bass === undefined ? "" : `/${move(bass)}`}${mark}`
  }
}
