import { Parser } from "htmlparser2"
import type { SongPage } from "./index.ts"

// Every song also exists under a language, /en/partitions/...: it is the same sheet, read from its French address so that it
// is recognized when added twice.
export const frenchAddress = (url: URL): URL => new URL(url.pathname.replace(/^\/[a-z]{2}(?=\/partitions\/)/, "") + url.search, url)

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10 }

// "Capo III", as the site writes it, or "Capo 3".
const readCapo = (text: string): number => {
  const fret = /capo\s*:?\s*([IVX]+|\d+)\b/i.exec(text)?.[1]?.toUpperCase()
  if (fret === undefined) return 0
  const values = [...fret].map((letter) => ROMAN[letter] ?? 0)
  const capo = /^\d/.test(fret)
    ? Number(fret)
    : values.reduce((sum, value, index) => (value < (values[index + 1] ?? 0) ? sum - value : sum + value), 0)
  return capo <= 12 ? capo : 0
}

const readTuning = (text: string): string => {
  const tuning = text.replace(/^[^:]*:\s*/, "").trim()
  return /\(standard\)/i.test(tuning) ? "" : tuning
}

const readLine = (line: string): string => {
  const text = line.trim()
  // "Refrain :" alone on its line is a section title.
  const label = /^([\p{L}\d][\p{L}\d ]{0,30}?)\s*:$/u.exec(text)?.[1]
  return label === undefined ? text : `[${label}]`
}

// The sheet is one block per line, where each chord is an empty element at its place in the lyrics.
export const readBoiteAChansons = (html: string): SongPage | null => {
  const texts: Record<string, string> = { dCapo: "", dAccordage: "" }
  let heading = ""
  let sheet = ""
  // The element being read, by its id, and how deep the parser is inside it.
  let reading: string | null = null
  let depth = 0

  const breakLine = () => {
    if (reading === "divPartition" && sheet !== "") sheet += "\n"
  }

  const parser = new Parser({
    onopentag(name, attributes) {
      if (name === "meta" && attributes["property"] === "og:title") heading = attributes["content"] ?? ""
      if (reading === null) {
        const id = attributes["id"] ?? ""
        if (id !== "divPartition" && !(id in texts)) return
        reading = id
        depth = 1
        return
      }
      depth++
      if (name === "br" || (name === "div" && !sheet.endsWith("\n"))) breakLine()
      const chord = attributes["data-a"]
      if (reading === "divPartition" && chord) sheet += `[${chord.replace(/♭/g, "b").replace(/♯/g, "#")}]`
    },
    ontext(text) {
      if (reading === "divPartition") sheet += text.replace(/[\r\n\t]+/g, "").replace(/\u00a0/g, " ")
      else if (reading !== null) texts[reading] += text
    },
    onclosetag(name) {
      if (reading === null) return
      if (name === "div") breakLine()
      if (--depth === 0) reading = null
    }
  })
  parser.end(html)

  // "Title (Artist) - Paroles et accords - ...", the end depending on the language: the page itself only has them in capitals.
  const names = /^(.+) \((.+?)\) - /.exec(heading)
  if (names === null) return null
  return {
    title: names[1]!,
    artist: names[2]!,
    content: sheet
      .split("\n")
      .map(readLine)
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
    capo: readCapo(texts["dCapo"]!),
    tuning: readTuning(texts["dAccordage"]!)
  }
}
