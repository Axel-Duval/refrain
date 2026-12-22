import { Schema } from "effect"
import { NonEmptyText, Text } from "./fields.ts"

export const SongId = Schema.String.pipe(Schema.brand("SongId"))
export type SongId = typeof SongId.Type

const fields = {
  title: NonEmptyText(200),
  artist: Text(200),
  // Lyrics with inline chords, see songText.ts for the format.
  content: NonEmptyText(100_000),
  // Fret of the capo, 0 without one. The chords are the shapes played with it.
  capo: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 12 })),
  // Empty for the standard tuning.
  tuning: Text(60),
  // Empty for a song typed by hand.
  sourceUrl: Text(2000)
}

export class SongInput extends Schema.Class<SongInput>("SongInput")(fields) {}

export class Song extends Schema.Class<Song>("Song")({
  id: SongId,
  ...fields,
  createdAt: Schema.String,
  updatedAt: Schema.String
}) {}

export class ImportUrlInput extends Schema.Class<ImportUrlInput>("ImportUrlInput")({
  url: Text(2000)
}) {}
