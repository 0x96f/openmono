import { Meta, Title } from "@solidjs/meta"
import { onCleanup, onMount, Show, type JSX } from "solid-js"
import { Dynamic } from "solid-js/web"
import { useI18n } from "~/components/i18n"
import { Top } from "~/components/top"
import { Footer } from "~/components/footer"
import { families, type Family } from "~/lib/families"
import { Copy } from "~/design/copy"
import { markdownPath } from "~/lib/site"
import { markdown, markdownShortcut, markdownView, restoreMarkdown } from "~/lib/view"

/** A family's page: its head, the top bar, the sections and the footer. */
export function Page(props: { family: Family; children: JSX.Element }) {
  const { t } = useI18n()
  onMount(() => {
    // The page as Markdown again, if the reader had it on; and opencode.ai's keys for it, "m" then "d".
    restoreMarkdown()
    const keys = markdownShortcut()
    document.addEventListener("keydown", keys)
    onCleanup(() => document.removeEventListener("keydown", keys))
  })
  return (
    <>
      <Title>{families[props.family].title}</Title>
      <Meta name="description" content={t("meta.description")} />
      <a class="skip" href="#content">
        {t("skip")}
      </a>
      <Top family={props.family} />
      <main id="content" tabindex="-1">
        {/* The page. It stays in place, out of sight, while the Markdown view shows (markdown-view.css). */}
        <div data-slot="page">{props.children}</div>
        {/* The page as its Markdown, the text of /index.md (lib/view.ts): loaded when first wanted. */}
        <Show when={markdown() && markdownView()}>
          {(view) => (
            <Dynamic component={view().MarkdownView} source={view().source} file={markdownPath.slice(1)} />
          )}
        </Show>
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
