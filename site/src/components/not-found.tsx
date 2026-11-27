import { Title } from "@solidjs/meta"
import { HttpStatusCode } from "@solidjs/start"
import { Footer } from "~/components/footer"
import { useI18n } from "~/components/i18n"
import { Rich } from "~/components/rich"
import { Top } from "~/components/top"
import { route } from "~/lib/language"

/** Any address but the page's own: a 404, with the way back to the page in the address's language. */
export function NotFound() {
  const { t, locale } = useI18n()
  return (
    <>
      <Title>{`${t("notFound.title")} · OpenMono`}</Title>
      <HttpStatusCode code={404} />
      <Top family="openmono" />
      <main id="content" tabindex="-1">
        <section class="not-found" aria-labelledby="not-found">
          <div class="head">
            {/* The size of a section's title (.head h2 in app.css). */}
            <h1 id="not-found" style={{ "font-size": "var(--fs-title)", "line-height": 1.3 }}>
              {t("notFound.title")}
            </h1>
            <p>
              <Rich text={t("notFound.text", { home: route(locale) })} />
            </p>
          </div>
        </section>
      </main>
      <Footer family="openmono" />
    </>
  )
}
