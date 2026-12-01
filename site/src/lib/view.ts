import { createSignal, type Component } from "solid-js"
import { markdownPath } from "~/lib/site"

/**
 * The Markdown view, after opencode.ai's: the footer's robot button (components/view-controls.tsx) shows the page
 * as its Markdown, the text of /index.md, in place of the page (components/page.tsx); the person button, the top
 * bar's "Home" (components/top.tsx) and the keys "m" then "d" lead back. The view's code and the Markdown load when first wanted. The choice
 * is kept for the tab's session, so a reload or another language's page keeps the view.
 */
export const markdownKey = "openmono-markdown-view"

type View = { MarkdownView: Component<{ source: string; file: string }>; source: string }

const [shown, setShown] = createSignal(false)
const [view, setView] = createSignal<View>()
let loading: Promise<View> | undefined

/** True while the page shows as Markdown. */
export const markdown = shown

/** The view's code and the page's Markdown, once they have loaded. */
export const markdownView = view

/** Loads the view once: its component and the text of the page's Markdown. */
export function loadMarkdown() {
  loading ??= Promise.all([
    import("~/components/markdown-view"),
    fetch(markdownPath).then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status))))),
  ]).then(([module, source]) => {
    const loaded = { MarkdownView: module.MarkdownView, source }
    setView(loaded)
    return loaded
  })
  // A failed load can be tried again.
  loading.catch(() => (loading = undefined))
  return loading
}

// Where the page was when the view turned on, to come back to.
let left: number | undefined

function show(next: boolean, fromFooter: boolean, user: boolean) {
  if (next && user) left = window.scrollY
  setShown(next)
  document.documentElement.toggleAttribute("data-markdown", next)
  delete document.documentElement.dataset.markdownBoot
  try {
    if (next) sessionStorage.setItem(markdownKey, "1")
    else sessionStorage.removeItem(markdownKey)
  } catch {
    // Without storage the view lasts until the page is left.
  }
  // The view starts at its top. Leaving it goes back to where the page was; with no such place (the view was on
  // when the page loaded), the footer's switch lands at the page's end, where the footer shows the same switch.
  const back = !next && left !== undefined ? left : !next && fromFooter ? document.documentElement.scrollHeight : 0
  if (!next) left = undefined
  window.scrollTo({ top: back })
  // Focus goes to the content that replaced what was focused, so the keyboard and a screen reader carry on there.
  if (user) document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true })
}

/** Turns the view on or off. `fromFooter` is true for the footer's own switch; `user` is false when the page
 * restores the view on load, which moves neither focus nor the place to come back to. */
export function toggleMarkdown(fromFooter = false, user = true) {
  if (shown()) return show(false, fromFooter, user)
  void loadMarkdown().then(
    () => !shown() && show(true, fromFooter, user),
    () => delete document.documentElement.dataset.markdownBoot,
  )
}

/** On a page's first render in the browser: the view again, if the reader had it on. */
export function restoreMarkdown() {
  try {
    if (sessionStorage.getItem(markdownKey) === "1") return toggleMarkdown(false, false)
  } catch {
    // No storage, no view to restore.
  }
  delete document.documentElement.dataset.markdownBoot
}

/**
 * The keydown listener for the view's shortcut, opencode.ai's: "m" starts loading the view, and "d" within 600ms
 * turns it on or off. Not with a modifier, and only while no control has focus: focus on the document, its body or
 * the page's main content (where the skip link and the view itself put it). A key pressed on a button, a link, a
 * tab, a field, a letter's cell or an "In use" screen is that control's alone.
 */
export function markdownShortcut() {
  let last = { key: "", time: 0 }
  return (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
    const focused = document.activeElement
    if (focused && focused !== document.body && focused !== document.documentElement && focused.localName !== "main") return
    const key = event.key.toLowerCase()
    if (key === "m") void loadMarkdown().catch(() => {})
    const quick = last.key === "m" && event.timeStamp - last.time < 600
    last = { key, time: event.timeStamp }
    if (key !== "d" || !quick) return
    last = { key: "", time: 0 }
    toggleMarkdown()
  }
}
