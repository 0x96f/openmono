import { useLocation } from "@solidjs/router"
import { isServer } from "solid-js/web"
import { I18nProvider } from "~/components/i18n"
import { NotFound } from "~/components/not-found"
import { fromPathname, fromTag } from "~/lib/language"

/**
 * Any address but the page's own, in every language: the routes of the pages take only their own addresses, so
 * everything else comes here. Under a language's address (`/de/…`) it is in that language.
 *
 * The build writes it once for each language (vite.config.ts): 404.html, de/404.html and the others, and the host
 * serves the nearest one above an unknown address. So in the browser the page's language is the document's, the
 * file that was served, whatever the address is: the scripts draw the same text as the file.
 */
export default function Missing() {
  const location = useLocation()
  return (
    <I18nProvider locale={isServer ? fromPathname(location.pathname) : fromTag(document.documentElement.lang)}>
      <NotFound />
    </I18nProvider>
  )
}
