import type { Locale } from "~/lib/language"
import type { Translation } from "./index"

/**
 * Where a page finds its language's translations without loading the others. On the server (the prerender, and the
 * dev server) entry-server.tsx registers every language's (server.ts). It writes the page's own into the document as
 * JSON, and the browser reads them from there: the scripts carry no language but English.
 */
export const translationElement = "translation"

const registered: Partial<Record<Locale, Translation>> = {}
let parsed: Translation | undefined

/** Server only: every language's translations. */
export const register = (translations: Partial<Record<Locale, Translation>>) => void Object.assign(registered, translations)

export function translationOf(locale: Locale): Translation {
  if (locale === "en") return {}
  if (import.meta.env.SSR) return registered[locale] ?? {}
  const text = document.getElementById(translationElement)?.textContent
  return (parsed ??= text ? JSON.parse(text) : {})
}

/** The JSON for the document: `<` escaped, so the text never closes its script element. */
export const translationJson = (locale: Locale) => JSON.stringify(translationOf(locale)).replace(/</g, "\\u003c")
