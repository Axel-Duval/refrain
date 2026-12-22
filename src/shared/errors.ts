import { Schema } from "effect"

// Every error the server reports to users: the code is its stable identity, which the app translates
// (web/src/i18n). The message is for logs and other clients.
const ERROR_MESSAGES = {
  sessionExpired: "Session expired, sign in again",
  songNotFound: "Song not found",
  invalidLink: "This link is not valid",
  siteNotSupported: "This site is not supported. You can paste the text of the song by hand.",
  siteUnreachable: "This site could not be reached",
  siteTimeout: "The site is taking too long to respond",
  siteError: "The site responded with an error",
  tooManyRedirects: "This link redirects too many times",
  pageTooLarge: "This page is too large",
  noSongFound: "No readable song on this page. Pro and Official versions cannot be imported."
} as const

export type ErrorCode = keyof typeof ERROR_MESSAGES
export const ErrorCode = Schema.Literals(Object.keys(ERROR_MESSAGES) as Array<ErrorCode>)

const ErrorFields = { code: ErrorCode, message: Schema.String, detail: Schema.optional(Schema.String) }

// `detail` is a technical complement, such as an HTTP status.
export const errorFields = (code: ErrorCode, detail?: string) => ({
  code,
  message: detail === undefined ? ERROR_MESSAGES[code] : `${ERROR_MESSAGES[code]} (${detail})`,
  ...(detail === undefined ? {} : { detail })
})

export class Unauthorized extends Schema.TaggedError<Unauthorized>()("Unauthorized", ErrorFields, { httpApiStatus: 401 }) {}

export class NotFound extends Schema.TaggedError<NotFound>()("NotFound", ErrorFields, { httpApiStatus: 404 }) {}

export class ImportFailed extends Schema.TaggedError<ImportFailed>()("ImportFailed", ErrorFields, { httpApiStatus: 422 }) {}
