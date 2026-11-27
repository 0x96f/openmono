import { useLocation } from "@solidjs/router"
import { I18nProvider } from "~/components/i18n"
import { NotFound } from "~/components/not-found"
import { fromPathname } from "~/lib/language"

/** Any address but the page's own. Under a language's address (`/de/…`) it is in that language. */
export default function Missing() {
  const location = useLocation()
  return (
    <I18nProvider locale={fromPathname(location.pathname)}>
      <NotFound />
    </I18nProvider>
  )
}
