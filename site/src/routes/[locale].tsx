import { useParams } from "@solidjs/router"
import { Show } from "solid-js"
import { I18nProvider } from "~/components/i18n"
import { NotFound } from "~/components/not-found"
import { OpenMono } from "~/components/openmono"
import { TRANSLATED } from "~/lib/language"

/**
 * The page in each language but English, at `/<code>`: every language of lib/language.ts, with its translations
 * from src/i18n/locales/<code>.ts. vite.config.ts prerenders one page for each. Any other one-word address is a 404.
 */
export default function Localized() {
  const params = useParams<{ locale: string }>()
  const locale = TRANSLATED.find((code) => code === params.locale)
  return (
    <Show
      when={locale}
      fallback={
        <I18nProvider locale="en">
          <NotFound />
        </I18nProvider>
      }
    >
      {(code) => (
        <I18nProvider locale={code()}>
          <OpenMono />
        </I18nProvider>
      )}
    </Show>
  )
}
