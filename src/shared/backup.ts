import { Schema } from "effect"
import { SongInput } from "./songs.ts"

export class Backup extends Schema.Class<Backup>("Backup")({
  format: Schema.Literal("refrain-1"),
  exportedAt: Schema.String,
  songs: Schema.Array(SongInput)
}) {}

export class RestoreResult extends Schema.Class<RestoreResult>("RestoreResult")({
  // Songs added; the ones already in the library are skipped.
  added: Schema.Int,
  skipped: Schema.Int
}) {}
