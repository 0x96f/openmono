import { createContext, useContext, type JSX } from "solid-js"
import { interpolate, numbers } from "~/content/numbers"
import { translator, type Translate } from "~/i18n"
import { translationOf } from "~/i18n/registry"
import { tag, type Locale } from "~/lib/language"

/**
 * The page's language: `t("faq.title")` is a string of src/i18n/source.ts in that language (the English where it
 * has no translation), and `fill` writes the numbers of a template that is not translated, in the language's format.
 */
export type I18n = { locale: Locale; t: Translate; fill: (template: string) => string }

function create(locale: Locale): I18n {
  const figures = numbers(tag(locale))
  return { locale, t: translator(locale, translationOf(locale)), fill: (template) => interpolate(template, figures) }
}

const Context = createContext<I18n>(create("en"))

/** Each page is one language from its first byte: a route wraps its page in this, and nothing changes it after. */
export function I18nProvider(props: { locale: Locale; children: JSX.Element }) {
  // Read once: the language is the page's.
  const value = create(props.locale)
  return <Context.Provider value={value}>{props.children}</Context.Provider>
}

export const useI18n = () => useContext(Context)
