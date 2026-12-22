import type { ErrorCode } from "@shared/errors.ts"
import { useSyncExternalStore } from "react"
import { en } from "./en.ts"
import { fr } from "./fr.ts"
import type { Message } from "./fr.ts"

export const LOCALES = { fr: "Français", en: "English" } as const
export type Locale = keyof typeof LOCALES
export type MessageKey = keyof typeof fr
type Params = Readonly<Record<string, string | number>>

const STORAGE_KEY = "refrain:locale"
const dictionaries: Record<Locale, Record<MessageKey, Message>> = { fr, en }

const detect = (): Locale => {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === "fr" || stored === "en") return stored
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en"
}

let current: Locale = detect()
document.documentElement.lang = current
const listeners = new Set<() => void>()

const setLocale = (locale: Locale) => {
  current = locale
  localStorage.setItem(STORAGE_KEY, locale)
  document.documentElement.lang = locale
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const translateTo = (locale: Locale, key: MessageKey, params: Params = {}): string => {
  const entry = dictionaries[locale][key]
  const template =
    typeof entry === "string" ? entry : new Intl.PluralRules(locale).select(Number(params["count"])) === "one" ? entry.one : entry.other
  return template.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match))
}

// For texts made outside of a component, such as the message of an error.
export const translate = (key: MessageKey, params?: Params): string => translateTo(current, key, params)

// The components using it render again when the language changes.
export const useI18n = () => {
  const locale = useSyncExternalStore(subscribe, () => current)
  return { locale, setLocale, t: (key: MessageKey, params?: Params) => translateTo(locale, key, params) }
}

export const isMessageKey = (key: string): key is MessageKey => Object.hasOwn(fr, key)

// Every error code of the server has a translation: a missing one fails the type check.
type Missing = Exclude<`errors.server.${ErrorCode}`, MessageKey>
export const everyErrorIsTranslated: [Missing] extends [never] ? true : never = true
