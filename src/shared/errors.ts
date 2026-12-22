import { Schema } from "effect"

// Every error the server reports to users: the code is its stable identity, the message is what the app shows.
const ERROR_MESSAGES = {
  sessionExpired: "Session expirée, reconnecte-toi",
  songNotFound: "Chanson introuvable",
  invalidLink: "Ce lien n'est pas valide",
  siteNotSupported: "Ce site n'est pas pris en charge. Tu peux coller le texte de la chanson à la main.",
  siteUnreachable: "Impossible de joindre ce site",
  siteTimeout: "Le site met trop de temps à répondre",
  siteError: "Le site a répondu avec une erreur",
  tooManyRedirects: "Ce lien redirige trop de fois",
  pageTooLarge: "Cette page est trop volumineuse",
  noSongFound: "Aucune chanson lisible sur cette page. Les versions Pro et Official ne peuvent pas être importées."
} as const

export type ErrorCode = keyof typeof ERROR_MESSAGES
export const ErrorCode = Schema.Literals(Object.keys(ERROR_MESSAGES) as Array<ErrorCode>)

const ErrorFields = { code: ErrorCode, message: Schema.String }

// `detail` is a technical complement, such as an HTTP status.
export const errorFields = (code: ErrorCode, detail?: string) => ({
  code,
  message: detail === undefined ? ERROR_MESSAGES[code] : `${ERROR_MESSAGES[code]} (${detail})`
})

export class Unauthorized extends Schema.TaggedError<Unauthorized>()("Unauthorized", ErrorFields, { httpApiStatus: 401 }) {}

export class NotFound extends Schema.TaggedError<NotFound>()("NotFound", ErrorFields, { httpApiStatus: 404 }) {}

export class ImportFailed extends Schema.TaggedError<ImportFailed>()("ImportFailed", ErrorFields, { httpApiStatus: 422 }) {}
