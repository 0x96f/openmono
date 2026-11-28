import { useParams, type RouteDefinition } from "@solidjs/router"
import { I18nProvider } from "~/components/i18n"
import { OpenMono } from "~/components/openmono"
import { parseLocale, TRANSLATED } from "~/lib/language"

// Only a language's own address is this route: any other one-word address is a 404 ([...404].tsx).
export const route = { matchFilters: { locale: [...TRANSLATED] } } satisfies RouteDefinition

/**
 * The page in each language but English, at `/<code>`: every language of lib/language.ts, with its translations
 * from src/i18n/locales/<code>.ts. vite.config.ts prerenders one page for each.
 */
export default function Localized() {
  const params = useParams<{ locale: string }>()
  return (
    <I18nProvider locale={parseLocale(params.locale) ?? "en"}>
      <OpenMono />
    </I18nProvider>
  )
}
