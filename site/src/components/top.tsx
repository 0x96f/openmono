import { createSignal, onCleanup, onMount, Show } from "solid-js"
import { useI18n } from "~/components/i18n"
import { installNavMenus } from "~/lib/nav-menus"
import type { Family } from "~/lib/families"
import { downloadUrl } from "~/lib/download"
import { route } from "~/lib/language"
import { markdownPath } from "~/lib/site"
import { markdown, markdownView, toggleMarkdown } from "~/lib/view"

/**
 * The bar: OpenCode's logo, the repository and the download. It stays fixed while the page scrolls under it. On a
 * window wider than the page's column it has no background and blends by difference, so its items invert against
 * what is under them; up to that width it is solid once the page has scrolled (app.css).
 *
 * In the Markdown view (lib/view.ts) the bar is solid at every width and holds the view's controls on its one row:
 * after the logo the way back and the file, which opens in a new tab, and before the repository the button that
 * copies the Markdown.
 */
export function Top(_props: { family: Family }) {
  const { t, locale } = useI18n()
  let header: HTMLElement | undefined
  const [copied, setCopied] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))
  const copy = () => {
    const source = markdownView()?.source
    if (source === undefined) return
    void navigator.clipboard.writeText(source).then(() => {
      setCopied(true)
      clearTimeout(timer)
      timer = setTimeout(() => setCopied(false), 1500)
    })
  }
  onMount(() => {
    onCleanup(installNavMenus())
    // Once the page has scrolled, the bar is solid where its items are over the page's column (app.css).
    const update = () => header?.toggleAttribute("data-scrolled", window.scrollY > 0)
    update()
    window.addEventListener("scroll", update, { passive: true })
    onCleanup(() => window.removeEventListener("scroll", update))
  })

  return (
    <header ref={header} class="top" data-design="accent">
      <a
        class="logo"
        href="https://opencode.ai"
        data-nav-logo
        aria-haspopup="menu"
        aria-expanded="false"
        aria-label="OpenCode"
        title="OpenCode"
      >
        <svg width="20" height="25" viewBox="0 0 240 300" fill="none" aria-hidden="true">
          <path d="M180 240H60V120H180V240Z" data-slot="inner" />
          <path d="M180 60H60V240H180V60ZM240 300H0V0H240V300Z" data-slot="code" />
        </svg>
      </a>
      <Show when={markdown()}>
        <nav class="view-crumbs">
          <a
            href={route(locale)}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              if (markdown()) toggleMarkdown()
            }}
          >
            {t("view.home")}
          </a>
          <span data-slot="bar" aria-hidden="true">
            |
          </span>
          <a href={markdownPath} target="_blank" data-slot="file" aria-current="page">
            {markdownPath.slice(1)}
            <svg width="6" height="6" viewBox="0 0 6 6" fill="none" aria-hidden="true">
              <path d="M0 0.5H5.5V6M5.5 0.5L0.25 5.75" stroke="currentColor" />
            </svg>
          </a>
        </nav>
      </Show>
      <div class="actions">
        <Show when={markdown()}>
          {/* "Copy as Markdown"; "Copy" where the bar is narrow (app.css). A screen reader hears the full name. */}
          <button type="button" class="view-copy" aria-label={t("view.copy")} onClick={copy}>
            <span aria-live="polite">
              <Show when={!copied()} fallback={t("copy.copied")}>
                <span data-slot="long">{t("view.copy")}</span>
                <span data-slot="short">{t("copy.copy")}</span>
              </Show>
            </span>
          </button>
        </Show>
        <a
          class="github"
          href="https://github.com/anomalyco/openmono"
          target="_blank"
          rel="noopener"
          aria-label={t("top.github")}
        >
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
          </svg>
        </a>
        {/* The download's size after its name, quieter; not on a phone, where the bar has no room (app.css). */}
        <a class="button" href={downloadUrl()}>
          {t("top.download")}
          <span data-slot="size">{t("top.size")}</span>
        </a>
      </div>
    </header>
  )
}
