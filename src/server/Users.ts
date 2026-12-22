import { Context, Effect, Layer, Schema } from "effect"
import { SqlClient, SqlSchema } from "effect/sql"
import { User } from "../shared/users.ts"
import { newId, nowIso } from "./Security.ts"

// What the OpenID Connect provider says about the person signing in.
export interface Identity {
  readonly issuer: string
  readonly subject: string
  readonly displayName: string | undefined
}

const DISPLAY_NAME_MAX = 60

export class Users extends Context.Service<
  Users,
  {
    // The account of this identity, created on its first sign-in. The provider decides who may use the app.
    signIn(identity: Identity): Effect.Effect<User>
  }
>()("refrain/server/Users") {
  static readonly layer = Layer.effect(
    Users,
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient

      const upsert = SqlSchema.findOne({
        Request: Schema.Struct({
          id: Schema.String,
          issuer: Schema.String,
          subject: Schema.String,
          displayName: Schema.String,
          createdAt: Schema.String
        }),
        Result: User,
        // The display name follows the provider's.
        execute: ({ createdAt, displayName, id, issuer, subject }) => sql`
          INSERT INTO users (id, issuer, subject, displayName, createdAt)
          VALUES (${id}, ${issuer}, ${subject}, ${displayName}, ${createdAt})
          ON CONFLICT (issuer, subject) DO UPDATE SET displayName = excluded.displayName
          RETURNING id, displayName, createdAt
        `
      })

      const signIn = Effect.fn("Users.signIn")(function* ({ displayName, issuer, subject }: Identity) {
        return yield* upsert({
          id: yield* newId,
          issuer,
          subject,
          displayName: (displayName ?? "").trim().slice(0, DISPLAY_NAME_MAX) || "Guitariste",
          createdAt: yield* nowIso
        }).pipe(Effect.orDie)
      })

      return Users.of({ signIn })
    })
  )
}
