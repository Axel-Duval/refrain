// The text of a song, as stored and edited. One line of text is one line of the song:
//   [Couplet 1]              a section title: a line that starts with brackets not holding a chord
//   [Bm]Paroles avec [A]accords   lyrics, each chord right before the syllable it falls on
//   [Bm]  [A]  [E]  x4       a line of chords alone
//   e|---2---|               tablature, kept in columns
// Free of dependencies, the web app bundles it.
import { isChord } from "./chords.ts"

export interface Segment {
  readonly chord: string | null
  readonly text: string
}

export type SongLine =
  | { readonly kind: "section"; readonly text: string }
  | { readonly kind: "lyrics" | "chords" | "tab"; readonly segments: ReadonlyArray<Segment> }
  | { readonly kind: "empty" }

const TAB_LINES = [
  /^\s*[A-Ga-g]?[#b]?\s*[|:].*-{2,}/,
  /^\s*[A-Ga-g][#b]?\s?-{2,}[-\d|hpbrsx/\\~()\s]*$/,
  /^\s*-[-\d|hpbrsx/\\~()\s]*-{3,}.*\|/
]

export const isTabLine = (text: string): boolean => TAB_LINES.some((pattern) => pattern.test(text))

// What may sit beside chords on a line without making it lyrics: bars, repeats, parentheses.
const isFiller = (text: string): boolean => /^(?:\s|[x×]\s?\d+|\d+\s?[x×]|[-|/\\().,:%*~–])*$/i.test(text)

// "Intro : " before chords, a section title written on the same line.
const LABEL = /^\s*([\p{L}\d][\p{L}\d .'’/-]{0,30}?)\s*:\s*/u

const splitChords = (text: string): ReadonlyArray<Segment> => {
  const segments: Array<Segment> = []
  let chord: string | null = null
  let start = 0
  for (const match of text.matchAll(/\[([^\][]+)\]/g)) {
    if (!isChord(match[1]!)) continue
    const before = text.slice(start, match.index)
    if (chord !== null || before !== "") segments.push({ chord, text: before })
    chord = match[1]!
    start = match.index + match[0].length
  }
  const rest = text.slice(start)
  if (chord !== null || rest !== "") segments.push({ chord, text: rest })
  return segments
}

const isChordLine = (segments: ReadonlyArray<Segment>): boolean =>
  segments.some((segment) => segment.chord !== null) && segments.every((segment) => isFiller(segment.text))

export const parseSong = (content: string): ReadonlyArray<SongLine> => {
  const lines: Array<SongLine> = []
  for (const raw of content.split(/\r?\n/)) {
    let text = raw.trimEnd()
    const section = /^\s*\[([^\][]+)\]/.exec(text)
    if (section !== null && !isChord(section[1]!)) {
      lines.push({ kind: "section", text: section[1]!.trim() })
      text = text.slice(section[0].length)
      if (text.trim() === "") continue
    }
    if (text === "") {
      lines.push({ kind: "empty" })
    } else if (isTabLine(text)) {
      // Chords right above a tablature mark its columns: they are laid out with it.
      const above = lines.at(-1)
      if (above?.kind === "chords") lines[lines.length - 1] = { ...above, kind: "tab" }
      lines.push({ kind: "tab", segments: [{ chord: null, text }] })
    } else {
      const label = LABEL.exec(text)
      const labelled = label !== null && isChordLine(splitChords(text.slice(label[0].length)))
      if (labelled) lines.push({ kind: "section", text: label[1]! })
      const segments = splitChords(labelled ? text.slice(label[0].length) : text)
      const alone = isChordLine(segments)
      lines.push({ kind: alone ? "chords" : "lyrics", segments })
    }
  }
  return lines
}

export const chordsOf = (lines: ReadonlyArray<SongLine>): ReadonlyArray<string> =>
  lines.flatMap((line) => ("segments" in line ? line.segments.flatMap((segment) => (segment.chord === null ? [] : [segment.chord])) : []))

// A line in fixed-width columns. Every chord keeps the column it was written at, even when a transposed name is longer or shorter.
export const inColumns = (segments: ReadonlyArray<Segment>, rename: (chord: string) => string): string => {
  let output = ""
  let column = 0
  for (const { chord, text } of segments) {
    if (chord !== null) {
      output =
        output.length < column ? output.padEnd(column) : output.trimEnd().length < output.length ? output.trimEnd().padEnd(column) : output
      output += rename(chord)
      column += chord.length
    }
    output = output.length < column ? output.padEnd(column) : output
    const overflow = Math.min(output.length - column, text.length - text.trimStart().length)
    output += text.slice(Math.max(0, overflow))
    column += text.length
  }
  return output
}

// A line of a site or of a pasted text, where chords are written above the lyrics instead of inside them.
export interface AnnotatedLine {
  readonly text: string
  readonly chords: ReadonlyArray<{ readonly column: number; readonly name: string }>
}

const withoutChords = ({ chords, text }: AnnotatedLine): string => {
  let rest = ""
  let start = 0
  for (const { column, name } of chords) {
    rest += `${text.slice(start, column)} `
    start = column + name.length
  }
  return rest + text.slice(start)
}

const insertChords = (text: string, chords: AnnotatedLine["chords"], replace: boolean): string => {
  let output = ""
  let start = 0
  for (const { column, name } of chords) {
    output += text.slice(start, column).padEnd(column - start)
    output += `[${name}]`
    start = replace ? column + name.length : column
  }
  return output + text.slice(start)
}

// Merges every line of chords into the lyrics below it.
export const inlineChords = (lines: ReadonlyArray<AnnotatedLine>): string => {
  const output: Array<string> = []
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!
    const next = lines[index + 1]
    const beside = withoutChords(line)
    const mergeable =
      line.chords.length > 0 &&
      isFiller(beside) &&
      next !== undefined &&
      next.chords.length === 0 &&
      next.text.trim() !== "" &&
      !/^\s*\[[^\][]+\]/.test(next.text) &&
      !isTabLine(next.text)
    if (!mergeable) {
      output.push(insertChords(line.text, line.chords, true).trimEnd())
      continue
    }
    const repeat = /[x×]\s?\d+|\d+\s?[x×]/i.exec(beside)?.[0]
    output.push(insertChords(next.text.trimEnd(), line.chords, false) + (repeat === undefined ? "" : `  (${repeat})`))
    index++
  }
  return output
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\n+|\s+$/g, "")
}

// Text copied from a site: a line made only of chord names is a line of chords. Text without any comes back unchanged.
export const convertPastedText = (text: string): string => {
  const lines = text
    .replace(/\t/g, "    ")
    .split(/\r?\n/)
    .map((line): AnnotatedLine => {
      if (isTabLine(line) || line.includes("[")) return { text: line, chords: [] }
      const label = LABEL.exec(line)?.[0].length ?? 0
      const words = [...line.slice(label).matchAll(/[^\s|()]+/g)]
      const chords = words.filter((word) => isChord(word[0])).map((word) => ({ column: label + word.index, name: word[0] }))
      return { text: line, chords: chords.length > 0 && isFiller(withoutChords({ text: line, chords }).slice(label)) ? chords : [] }
    })
  return lines.some((line) => line.chords.length > 0) ? inlineChords(lines) : text
}
