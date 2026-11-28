/**
 * The page's languages, after opencode.ai's (services/site/src/lib/language.ts there): the same codes, labels and
 * URL prefixes. English is at `/`, each other language at `/<code>`, each its own prerendered page.
 *
 * To add a language: add its code here (LOCALES, LABEL, ENGLISH, TAG) and its translations in
 * src/i18n/locales/<code>.ts. The route, the prerendered page, the head's alternates, the sitemap and the footer's
 * list all read LOCALES. opencode.ai also has zh, zht, ko, ja, ar and th: OpenMono has no characters for them yet.
 */
export const LOCALES = ["en", "de", "es", "fr", "it", "da", "pl", "ru", "uk", "no", "br", "tr"] as const

export type Locale = (typeof LOCALES)[number]

/** Every language but English: the ones with a translation file and a page of their own. */
export const TRANSLATED = LOCALES.filter((locale): locale is Exclude<Locale, "en"> => locale !== "en")

const LABEL = {
  en: "English",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  da: "Dansk",
  pl: "Polski",
  ru: "Русский",
  uk: "Українська",
  no: "Norsk",
  br: "Português (Brasil)",
  tr: "Türkçe",
} satisfies Record<Locale, string>

// The language's name in English, shown beside its own name for readers who can't read the page.
const ENGLISH = {
  en: "English",
  de: "German",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  da: "Danish",
  pl: "Polish",
  ru: "Russian",
  uk: "Ukrainian",
  no: "Norwegian",
  br: "Portuguese, Brazil",
  tr: "Turkish",
} satisfies Record<Locale, string>

// The BCP 47 tag: `<html lang>`, `hreflang` and the number format.
const TAG = {
  en: "en",
  de: "de",
  es: "es",
  fr: "fr",
  it: "it",
  da: "da",
  pl: "pl",
  ru: "ru",
  uk: "uk",
  no: "no",
  br: "pt-BR",
  tr: "tr",
} satisfies Record<Locale, string>

export function parseLocale(value: unknown): Locale | undefined {
  return (LOCALES as readonly unknown[]).includes(value) ? (value as Locale) : undefined
}

/** The language of an address: `/de` and `/de/` are German, anything else English. */
export const fromPathname = (pathname: string) => parseLocale(pathname.split("/")[1]) ?? "en"

/** The language of a document's `lang`: its tag's, or English. */
export const fromTag = (value: string): Locale => LOCALES.find((locale) => TAG[locale] === value) ?? "en"

/** The page's address in a language, from the root. */
export const route = (locale: Locale) => (locale === "en" ? "/" : `/${locale}`)

/**
 * Where the build writes a language's page for an address the site does not have: `/404` (404.html) in English,
 * `/de/404` (de/404.html) in German. A host that serves the nearest 404.html answers every unknown address under
 * `/de/` with the German one.
 */
export const missing = (locale: Locale) => (locale === "en" ? "/404" : `/${locale}/404`)

export const label = (locale: Locale) => LABEL[locale]

export const english = (locale: Locale) => ENGLISH[locale]

export const tag = (locale: Locale) => TAG[locale]
