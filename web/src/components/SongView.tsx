import { readChord, transposer } from "@shared/chords.ts"
import type { Transpose } from "@shared/chords.ts"
import { chordsOf, inColumns, parseSong } from "@shared/songText.ts"
import type { Segment, SongLine } from "@shared/songText.ts"
import { Fragment, useMemo, useState } from "react"
import { cx } from "../ui/index.ts"
import { ChordDialog } from "./ChordDialog.tsx"

const NBSP = "\u00a0"

type OpenChord = (name: string) => void

// A chord of the song: a tap shows how to play it. It takes the place of its text and no more, the invisible ::before gives
// the finger a larger target. It stays above the words around it, which may cover a chord that hangs over them.
function Chord({ name, onOpen }: { readonly name: string; readonly onOpen: OpenChord }) {
  if (readChord(name) === null) return name
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={cx(
        "relative z-[1] m-0 cursor-pointer rounded-[4px] border-0 bg-transparent p-0 [font:inherit] whitespace-nowrap text-inherit",
        "before:absolute before:-inset-x-1 before:-top-2 before:-bottom-1 hover:underline"
      )}
      onClick={() => onOpen(name)}
    >
      {name}
    </button>
  )
}

interface Part extends Segment {
  // Keeps the width of its chord free. Otherwise the chord may hang over the words that follow, so that a long chord on a
  // short word leaves no hole in the lyrics.
  readonly roomy: boolean
}

// A low estimate of the width of a text, in em: better a small hole in the lyrics than two chords on top of each other.
const narrowestWidth = (text: string): number =>
  [...text].reduce((width, letter) => width + (/[\s.,;:!|'’iIjltfr()-]/.test(letter) ? 0.22 : 0.45), 0)
const widestChord = (chord: string): number => chord.length * 0.75 + 0.35

// The text cut into words, each made of the pieces its chords fall on: a line only wraps between words, and a chord never
// leaves its syllable.
const toWords = (segments: ReadonlyArray<Segment>): ReadonlyArray<ReadonlyArray<Part>> => {
  const words: Array<Array<Part>> = []
  let open = false
  for (const { chord, text } of segments) {
    const pieces = text.match(/\S+\s*|\s+/g) ?? [""]
    // Alone before the next chord, a piece is as wide as its chord needs. With more words after it, they may be room enough.
    const roomy = chord !== null && (pieces.length === 1 || narrowestWidth(text) < widestChord(chord))
    pieces.forEach((piece, index) => {
      const part = { chord: index === 0 ? chord : null, text: piece, roomy }
      if (open) words.at(-1)!.push(part)
      else words.push([part])
      open = !/\s$/.test(piece)
    })
  }
  return words
}

interface LineProps {
  readonly segments: ReadonlyArray<Segment>
  readonly rename: Transpose
  readonly onOpen: OpenChord
}

function Lyrics({ onOpen, rename, segments }: LineProps) {
  if (segments.every((segment) => segment.chord === null))
    return <p className="m-0 whitespace-pre-wrap">{segments.map((segment) => segment.text).join("")}</p>
  return (
    <p className="m-0 mt-[0.15em]">
      {toWords(segments).map((parts, word) => (
        <span key={word} className="inline-block max-w-full align-bottom whitespace-nowrap">
          {parts.map(({ chord, text, roomy }, part) => (
            <span key={part} className="inline-block align-bottom">
              <span className={cx("block text-[0.92em] leading-[1.25] font-black text-brand", roomy ? "pr-[0.35em]" : "w-0")}>
                {chord === null ? NBSP : <Chord name={rename(chord)} onOpen={onOpen} />}
              </span>
              <span className="block leading-[1.35] whitespace-pre">{text === "" ? NBSP : text}</span>
            </span>
          ))}
        </span>
      ))}
    </p>
  )
}

function Chords({ onOpen, rename, segments }: LineProps) {
  return (
    <p className="m-0 leading-[1.6] whitespace-pre-wrap">
      {segments.map(({ chord, text }, index) => (
        <span key={index}>
          {chord !== null && (
            <strong className="font-black text-brand">
              <Chord name={rename(chord)} onOpen={onOpen} />
            </strong>
          )}
          {/* A single space between two chords is too tight to read. */}
          {text.replace(/^ (?! )/, "  ")}
        </span>
      ))}
    </p>
  )
}

// A line of a tablature, or the chords written in columns above it.
function TabRow({ onOpen, rename, segments }: LineProps) {
  const line = inColumns(segments, rename)
  if (segments.every((segment) => segment.chord === null)) return line
  return line.split(/(\S+)/).map((word, index) => (index % 2 === 0 ? word : <Chord key={index} name={word} onOpen={onOpen} />))
}

// Tablature lines that follow each other scroll sideways as one.
const toBlocks = (
  lines: ReadonlyArray<SongLine>
): ReadonlyArray<SongLine | { readonly kind: "tabs"; readonly rows: ReadonlyArray<ReadonlyArray<Segment>> }> => {
  const blocks: Array<SongLine | { readonly kind: "tabs"; readonly rows: Array<ReadonlyArray<Segment>> }> = []
  for (const line of lines) {
    const previous = blocks.at(-1)
    if (line.kind !== "tab") blocks.push(line)
    else if (previous?.kind === "tabs") previous.rows.push(line.segments)
    else blocks.push({ kind: "tabs", rows: [line.segments] })
  }
  return blocks
}

// A song laid out for playing. `size` is the text size in pixels.
export function SongView({
  capo,
  content,
  semitones = 0,
  size,
  tuning
}: {
  readonly content: string
  readonly capo: number
  readonly tuning: string
  readonly semitones?: number
  readonly size: number
}) {
  const [opened, setOpened] = useState<string | null>(null)
  const lines = useMemo(() => parseSong(content), [content])
  const blocks = useMemo(() => toBlocks(lines), [lines])
  const rename = useMemo(() => transposer(chordsOf(lines), semitones), [lines, semitones])
  return (
    <>
      <div className="font-medium [overflow-wrap:anywhere]" style={{ fontSize: `${size}px` }} data-testid="song">
        {blocks.map((block, index) => {
          switch (block.kind) {
            case "section":
              return (
                <h2 key={index} className="mt-[0.6em] mb-[0.2em] text-[0.85em] font-extrabold text-muted first:mt-0">
                  {block.text}
                </h2>
              )
            case "empty":
              return <div key={index} className="h-[0.8em]" />
            case "tabs":
              return (
                <pre key={index} className="my-[0.4em] overflow-x-auto font-mono text-[0.8em] leading-[1.35]">
                  {block.rows.map((row, line) => (
                    <Fragment key={line}>
                      {line > 0 && "\n"}
                      <TabRow segments={row} rename={rename} onOpen={setOpened} />
                    </Fragment>
                  ))}
                </pre>
              )
            case "chords":
              return <Chords key={index} segments={block.segments} rename={rename} onOpen={setOpened} />
            default:
              return <Lyrics key={index} segments={block.segments} rename={rename} onOpen={setOpened} />
          }
        })}
      </div>
      {opened !== null && <ChordDialog name={opened} capo={capo} tuning={tuning} onClose={() => setOpened(null)} />}
    </>
  )
}
