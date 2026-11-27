import { I18nProvider } from "~/components/i18n"
import { OpenMono } from "~/components/openmono"

/** The page in English, at `/`. The other languages are at `/<code>` (routes/[locale].tsx). */
export default function English() {
  return (
    <I18nProvider locale="en">
      <OpenMono />
    </I18nProvider>
  )
}
