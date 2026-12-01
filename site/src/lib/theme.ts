/**
 * The page's theme, after opencode.ai's: the system's (the default), light or dark, chosen with the footer's switch
 * (components/view-controls.tsx) and kept in localStorage. `data-theme` on <html> sets `color-scheme` (app.css), so
 * every `light-dark()` colour follows it. With no choice, or "system", there is no attribute and the system decides.
 */
export const themes = ["system", "light", "dark"] as const

export type Theme = (typeof themes)[number]

export const themeKey = "openmono-theme"

// The page's ground in each theme (--grey-1 in app.css), for the browser's bar.
const ground = { light: "#fbfbfb", dark: "#0c0c0c" }

/** The saved choice. */
export function savedTheme(): Theme {
  try {
    return themes.find((theme) => theme === localStorage.getItem(themeKey)) ?? "system"
  } catch {
    return "system"
  }
}

/** Shows a theme and keeps the choice. */
export function chooseTheme(theme: Theme) {
  try {
    localStorage.setItem(themeKey, theme)
  } catch {
    // A browser that keeps nothing still shows the theme until the page is left.
  }
  // Every colour changes at once: no transitions for two frames (app.css), but the switch's own icons cross-fade.
  const root = document.documentElement
  root.dataset.themeSwitching = ""
  requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.themeSwitching))
  if (theme === "system") delete root.dataset.theme
  else root.dataset.theme = theme
  // The browser's bar: the chosen theme's ground, or with "system" each tag's own, by its media query.
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.content = theme === "dark" || (theme === "system" && meta.media.includes("dark")) ? ground.dark : ground.light
  })
  const scheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (scheme) scheme.content = theme === "system" ? "light dark" : theme
}

/**
 * Runs in the head, before the first paint (entry-server.tsx), on every language's static page: the saved theme is
 * on <html> before anything is drawn, so a reload never flashes the other theme. With `markdownKey` it also marks
 * a page whose reader had the Markdown view on (lib/view.ts), so the page stays hidden until the view has loaded;
 * the page for an unknown address has no Markdown view, and passes none.
 */
export const bootScript = (markdownKey?: string) =>
  `(()=>{try{const r=document.documentElement,t=localStorage.getItem("${themeKey}");if(t==="light"||t==="dark"){r.dataset.theme=t;document.querySelectorAll('meta[name="theme-color"]').forEach((m)=>{m.content=t==="dark"?"${ground.dark}":"${ground.light}"});const c=document.querySelector('meta[name="color-scheme"]');if(c)c.content=t}${markdownKey ? `if(sessionStorage.getItem("${markdownKey}")==="1")r.dataset.markdownBoot=""` : ""}}catch{}})()`
