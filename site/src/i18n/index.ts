import { interpolate, numbers } from "~/content/numbers"
import { tag, type Locale } from "~/lib/language"
import { source, type Id } from "./source"

export type { Id } from "./source"

/**
 * One language's translations (src/i18n/locales/<code>.ts): the translated template for each id of source.ts. An
 * id that is left out shows the English.
 */
export type Translation = Partial<Record<Id, string>>

/** A page's own values for a template, beside the numbers: `{{letter}}`, `{{name}}`, `{{home}}`. */
export type Values = Record<string, string>

export type Translate = (id: Id, values?: Values) => string

/**
 * The page's text in one language: the translation of an id, or the English where the language has none, with the
 * numbers in the language's format.
 */
export function translator(locale: Locale, translation: Translation = {}): Translate {
  const figures = numbers(tag(locale))
  return (id, values) => interpolate(translation[id] ?? source[id], values ? { ...figures, ...values } : figures)
}
