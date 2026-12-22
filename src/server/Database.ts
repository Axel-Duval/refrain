import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-node"
import { Effect, Layer } from "effect"
import { SqlClient } from "effect/sql"

export const migrations = {
  "0001_init": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    yield* sql`
      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        issuer TEXT NOT NULL,
        subject TEXT NOT NULL,
        displayName TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        UNIQUE (issuer, subject)
      )
    `
    yield* sql`
      CREATE TABLE sessions (
        tokenHash TEXT PRIMARY KEY,
        userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expiresAt INTEGER NOT NULL
      )
    `
    yield* sql`
      CREATE TABLE songs (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        artist TEXT NOT NULL,
        content TEXT NOT NULL,
        capo INTEGER NOT NULL,
        tuning TEXT NOT NULL,
        sourceUrl TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `
    yield* sql`CREATE INDEX songs_userId ON songs (userId)`
  })
}

const Migrations = SqliteMigrator.layer({ loader: SqliteMigrator.fromRecord(migrations) })

// Foreign keys are enabled per connection, so the pragma runs on the live client.
const ForeignKeys = Layer.effectDiscard(
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    yield* sql`PRAGMA foreign_keys = ON`
  })
)

export const databaseLayer = (filename: string) =>
  Migrations.pipe(Layer.provideMerge(ForeignKeys), Layer.provideMerge(SqliteClient.layer({ filename })))
