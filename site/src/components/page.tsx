import { Meta, Title } from "@solidjs/meta"
import { Show, type JSX } from "solid-js"
import { useI18n } from "~/components/i18n"
import { Top } from "~/components/top"
import { Footer } from "~/components/footer"
import { families, type Family } from "~/lib/families"
import { Copy } from "~/design/copy"

/** A family's page: its head, the top bar, the sections and the footer. */
export function Page(props: { family: Family; children: JSX.Element }) {
  const { t } = useI18n()
  return (
    <>
      <Title>{families[props.family].title}</Title>
      <Meta name="description" content={t("meta.description")} />
      <a class="skip" href="#content">
        {t("skip")}
      </a>
      <Top family={props.family} />
      <main id="content" tabindex="-1">
        {props.children}
      </main>
      <Footer family={props.family} />
    </>
  )
}

/** A section's heading and its sentence. */
export function Head(props: { id: string; title: string; children?: JSX.Element }) {
  return (
    <div class="head" data-design="heads spacing">
      <h2 id={props.id}>{props.title}</h2>
      <Show when={props.children}>
        <p>
          <Copy id={props.id}>{props.children}</Copy>
        </p>
      </Show>
    </div>
  )
}
