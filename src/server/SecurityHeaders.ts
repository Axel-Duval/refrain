import { Effect } from "effect"
import { HttpRouter, HttpServerResponse } from "effect/http"

// The app is a single-origin bundle: scripts, styles, fonts and the API all come from the server itself. Icons are CSS
// masks drawn from data: URLs, so images allow those. Nothing is inline.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join("; ")

export const SECURITY_HEADERS = {
  "content-security-policy": CONTENT_SECURITY_POLICY,
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff"
}

// Installed on every route, the API and the web app alike.
export const SecurityHeaders = HttpRouter.middleware(
  (httpEffect) => Effect.map(httpEffect, (response) => HttpServerResponse.setHeaders(response, SECURITY_HEADERS)),
  { global: true }
)
