import { Context, Effect, Layer, Schema } from "effect"
import { SqlClient, SqlSchema } from "effect/sql"
import { Backup, RestoreResult } from "../shared/backup.ts"
import { errorFields, NotFound } from "../shared/errors.ts"
import { Song, SongId, SongInput } from "../shared/songs.ts"
import type { UserId } from "../shared/users.ts"
import { newId, nowIso } from "./Security.ts"

const toInput = ({ artist, capo, content, sourceUrl, title, tuning }: SongInput) =>
  new SongInput({ artist, capo, content, sourceUrl, title, tuning })

const contentKey = (song: SongInput) => JSON.stringify([song.title, song.artist, song.content])

// The songs of each account. Every query is bound to a user: another person's song is simply not found.
export class Songs extends Context.Service<
  Songs,
  {
    list(userId: UserId): Effect.Effect<ReadonlyArray<Song>>
    create(userId: UserId, input: SongInput): Effect.Effect<Song>
    update(userId: UserId, id: SongId, input: SongInput): Effect.Effect<Song, NotFound>
    remove(userId: UserId, id: SongId): Effect.Effect<void, NotFound>
    export(userId: UserId): Effect.Effect<Backup>
    // Adds the songs of a backup in one transaction, except those already there.
    restore(userId: UserId, backup: Backup): Effect.Effect<RestoreResult>
  }
>()("refrain/server/Songs") {
  static readonly layer = Layer.effect(
    Songs,
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const columns = sql`id, title, artist, content, capo, tuning, sourceUrl, createdAt, updatedAt`

      const selectAll = SqlSchema.findAll({
        Request: Schema.String,
        Result: Song,
        execute: (userId) => sql`SELECT ${columns} FROM songs WHERE userId = ${userId} ORDER BY title COLLATE NOCASE, id`
      })

      const list = (userId: UserId) => selectAll(userId).pipe(Effect.orDie)

      const create = Effect.fn("Songs.create")(function* (userId: UserId, input: SongInput) {
        const id = SongId.make(yield* newId)
        const now = yield* nowIso
        yield* sql`
          INSERT INTO songs (id, userId, title, artist, content, capo, tuning, sourceUrl, createdAt, updatedAt)
          VALUES (${id}, ${userId}, ${input.title}, ${input.artist}, ${input.content}, ${input.capo}, ${input.tuning},
                  ${input.sourceUrl}, ${now}, ${now})
        `.pipe(Effect.orDie)
        return new Song({ ...toInput(input), id, createdAt: now, updatedAt: now })
      })

      const updateOne = SqlSchema.findAll({
        Request: Schema.Struct({ userId: Schema.String, id: SongId, input: SongInput, now: Schema.String }),
        Result: Song,
        execute: ({ id, input, now, userId }) => sql`
          UPDATE songs SET title = ${input.title}, artist = ${input.artist}, content = ${input.content}, capo = ${input.capo},
            tuning = ${input.tuning}, sourceUrl = ${input.sourceUrl}, updatedAt = ${now}
          WHERE id = ${id} AND userId = ${userId} RETURNING ${columns}
        `
      })

      const update = Effect.fn("Songs.update")(function* (userId: UserId, id: SongId, input: SongInput) {
        const [song] = yield* updateOne({ userId, id, input, now: yield* nowIso }).pipe(Effect.orDie)
        return song ?? (yield* new NotFound(errorFields("songNotFound")))
      })

      const remove = Effect.fn("Songs.remove")(function* (userId: UserId, id: SongId) {
        const removed = yield* sql`DELETE FROM songs WHERE id = ${id} AND userId = ${userId} RETURNING id`.pipe(Effect.orDie)
        if (removed.length === 0) return yield* new NotFound(errorFields("songNotFound"))
      })

      const exportAll = Effect.fn("Songs.export")(function* (userId: UserId) {
        return new Backup({ format: "refrain-1", exportedAt: yield* nowIso, songs: (yield* list(userId)).map(toInput) })
      })

      const restore = Effect.fn("Songs.restore")(function* (userId: UserId, backup: Backup) {
        return yield* Effect.gen(function* () {
          const known = new Set((yield* list(userId)).map(contentKey))
          let added = 0
          for (const song of backup.songs) {
            if (known.has(contentKey(song))) continue
            known.add(contentKey(song))
            yield* create(userId, song)
            added++
          }
          return new RestoreResult({ added, skipped: backup.songs.length - added })
        }).pipe(sql.withTransaction, Effect.orDie)
      })

      return Songs.of({ list, create, update, remove, export: exportAll, restore })
    })
  )
}
