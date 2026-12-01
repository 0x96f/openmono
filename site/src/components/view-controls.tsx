import { createSignal, For, onCleanup, onMount, Show } from "solid-js"
import { useI18n } from "~/components/i18n"
import { markdownPath } from "~/lib/site"
import { chooseTheme, savedTheme, themes, type Theme } from "~/lib/theme"
import { loadMarkdown, markdown, toggleMarkdown } from "~/lib/view"

/**
 * The footer's two switches, after opencode.ai's "cycle" controls (its component/site/site-controls.tsx): the theme,
 * one button that goes from the system's to the opposite theme, then the system's own, and the view, a robot that shows the page as its
 * Markdown and, in that view, a person that leads back. The view's switch is a real link to the page's Markdown, so
 * a middle click or "Open in new tab" opens the file. Without `markdown` there is only the theme: the page for an
 * address the site does not have has no Markdown.
 */
export function ViewControls(props: { markdown?: boolean }) {
  const { t } = useI18n()
  // The server knows no choice, so the label starts as the system's and takes the saved one in the browser. The
  // icon on show follows <html data-theme> (view-controls.css), which is set before the first paint.
  const [theme, setTheme] = createSignal<Theme>("system")
  // From the system's theme the first press shows a change: the opposite of the system's, then the same, then back.
  const [dark, setDark] = createSignal(false)
  onMount(() => {
    setTheme(savedTheme())
    const query = matchMedia("(prefers-color-scheme: dark)")
    setDark(query.matches)
    const change = () => setDark(query.matches)
    query.addEventListener("change", change)
    onCleanup(() => query.removeEventListener("change", change))
  })
  const order = (): Theme[] => (dark() ? ["system", "light", "dark"] : ["system", "dark", "light"])
  const next = () => order()[(order().indexOf(theme()) + 1) % themes.length] ?? "system"
  const prefetch = () => void loadMarkdown().catch(() => {})
  return (
    <div data-component="view-controls" role="group" aria-label={t("theme.label")}>
      <button
        type="button"
        data-slot="theme"
        aria-label={t("theme.cycle", { theme: t(`theme.${theme()}`), next: t(`theme.${next()}`) })}
        onClick={() => {
          const value = next()
          setTheme(value)
          chooseTheme(value)
        }}
      >
        {/* All three icons stay in place, so the change cross-fades. */}
        <For each={themes}>
          {(item) => (
            <span data-slot="icon" data-icon={item}>
              <ThemeIcon theme={item} />
            </span>
          )}
        </For>
      </button>
      <Show when={props.markdown !== false}>
        <a
          href={markdownPath}
          data-slot="view"
          aria-label={markdown() ? t("view.person") : t("view.markdown")}
          data-active={markdown() ? "" : undefined}
          onPointerEnter={prefetch}
          onFocus={prefetch}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            toggleMarkdown(true)
          }}
        >
          {/* In the Markdown view the switch offers the way back: a person instead of the robot. */}
          <Show when={markdown()} fallback={<AgentIcon />}>
            <PersonIcon />
          </Show>
        </a>
      </Show>
    </div>
  )
}

// opencode.ai's icons (its component/site/icons.tsx and site-controls.tsx), on the 16px grid at 14px.

function ThemeIcon(props: { theme: Theme }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <Show when={props.theme === "light"}>
        <circle cx="8" cy="8" r="2" />
        <path d="M8 1V4M8 12V15M1 8H4M12 8H15M3.125 3.125L5.125 5.125M10.875 10.875L12.875 12.875M12.875 3.125L10.875 5.125M5.125 10.875L3.125 12.875" />
      </Show>
      <Show when={props.theme === "dark"}>
        <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5A5.5 5.5 0 1 0 13.5 9.5Z" stroke-linejoin="round" />
      </Show>
      <Show when={props.theme === "system"}>
        <rect x="2" y="2.75" width="12" height="8.5" />
        <path d="M5.5 14H10.5M8 11.25V14" />
      </Show>
    </svg>
  )
}

// A robot's face.
function AgentIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <rect x="2.125" y="2.125" width="11.75" height="11.75" />
      <path d="M0.875 6V10M15.125 6V10" />
      <rect x="4.875" y="5.75" width="2" height="4.5" fill="currentColor" stroke="none" />
      <rect x="9.125" y="5.75" width="2" height="4.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

// A person's face: eyes and a smile, drawn a little larger in the same box to match the robot's ink.
function PersonIcon() {
  return (
    <svg width="14" height="14" viewBox="1.45 1.3 13.1 13.1" fill="none" stroke="currentColor" stroke-width="1.02" aria-hidden="true">
      <rect x="4.5" y="3.5" width="2" height="4" fill="currentColor" stroke="none" />
      <rect x="9.5" y="3.5" width="2" height="4" fill="currentColor" stroke="none" />
      <path d="M3.25 9.25Q8 14 12.75 9.25" />
    </svg>
  )
}
