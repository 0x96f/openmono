import { Title } from "@solidjs/meta"
import { HttpStatusCode } from "@solidjs/start"
import { Footer } from "~/components/footer"
import { Top } from "~/components/top"

/** Any address but the page's own: a 404, with the way back to the page. */
export default function NotFound() {
  return (
    <>
      <Title>Page not found · OpenMono</Title>
      <HttpStatusCode code={404} />
      <Top family="openmono" />
      <main id="content" tabindex="-1">
        <section aria-labelledby="not-found">
          <div class="head">
            {/* The size of a section's title (.head h2 in app.css). */}
            <h1 id="not-found" style={{ "font-size": "var(--fs-title)", "line-height": 1.3 }}>
              Page not found
            </h1>
            <p>
              This address has no page.{" "}
              <a href="/" style={{ "text-decoration": "underline" }}>
                OpenMono
              </a>{" "}
              is one page.
            </p>
          </div>
        </section>
      </main>
      <Footer family="openmono" />
    </>
  )
}
