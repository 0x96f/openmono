import { createSignal, createUniqueId, For, onCleanup, onMount } from "solid-js"
import { useI18n } from "~/components/i18n"
import { label, LOCALES, route, tag } from "~/lib/language"

/**
 * The page's language, in the footer: its name and a small arrow, a select that opens the list of languages, after
 * opencode.ai's LanguagePicker (services/site/src/component/language-picker.tsx there). Each row is a language's own
 * name, and the page's has the bar at the list's edge. The select's name for a screen reader is "Language: English",
 * and the list's "Language", in the page's language. The list is a popover
 * in the top layer, so nothing clips it and the page doesn't move: anchored to the select, on the side with more
 * room. On a touch screen the same list is a sheet at the foot of the window (language-picker.css, which app.tsx
 * loads with the page's other styles). Each row is a
 * plain link to the page in that language, so it works without JavaScript and search engines follow it. Escape and
 * a click outside close it (the popover's own behaviour); the arrow keys, Home and End move between the rows.
 */
export function LanguagePicker() {
  const { t, locale } = useI18n()
  const id = createUniqueId()
  const menuId = `language-${id}`
  const anchor = `--language-${id}`
  const [open, setOpen] = createSignal(false)
  let trigger!: HTMLButtonElement
  let menu!: HTMLDivElement

  onMount(() => {
    // Browsers without CSS anchor positioning: the list is placed from the select's box, on the side with more room.
    const place = () => {
      if (CSS.supports("position-anchor", "--a") || matchMedia("(hover: none) and (pointer: coarse)").matches) return
      const box = trigger.getBoundingClientRect()
      const above = box.top > window.innerHeight - box.bottom
      const room = (above ? box.top : window.innerHeight - box.bottom) - 16
      menu.style.maxHeight = `${Math.min(416, room)}px`
      menu.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - menu.offsetWidth - 8))}px`
      menu.style.top = above ? "auto" : `${box.bottom}px`
      menu.style.bottom = above ? `${window.innerHeight - box.top}px` : "auto"
      menu.style.transformOrigin = above ? "bottom left" : "top left"
    }
    const toggle = (event: Event) => {
      const opened = (event as ToggleEvent).newState === "open"
      setOpen(opened)
      if (!opened) return
      place()
      // Opened from the keyboard: focus moves to the current language.
      if (trigger.matches(":focus-visible")) menu.querySelector<HTMLElement>('[aria-current="true"]')?.focus()
    }
    const key = (event: KeyboardEvent) => {
      const rows = [...menu.querySelectorAll<HTMLElement>("a")]
      const at = rows.indexOf(document.activeElement as HTMLElement)
      const next =
        event.key === "ArrowDown" ? rows[(at + 1) % rows.length]
        : event.key === "ArrowUp" ? rows[(at - 1 + rows.length) % rows.length]
        : event.key === "Home" ? rows[0]
        : event.key === "End" ? rows.at(-1)
        : undefined
      if (!next) return
      event.preventDefault()
      next.focus()
    }
    const moved = () => menu.matches(":popover-open") && place()
    menu.addEventListener("toggle", toggle)
    menu.addEventListener("keydown", key)
    window.addEventListener("scroll", moved, { passive: true })
    window.addEventListener("resize", moved)
    onCleanup(() => {
      menu.removeEventListener("toggle", toggle)
      menu.removeEventListener("keydown", key)
      window.removeEventListener("scroll", moved)
      window.removeEventListener("resize", moved)
    })
  })

  return (
    <div data-component="language-picker">
      <button
        ref={trigger}
        type="button"
        data-slot="trigger"
        popovertarget={menuId}
        aria-expanded={open() ? "true" : "false"}
        aria-label={`${t("footer.language")}: ${label(locale)}`}
        style={{ "anchor-name": anchor }}
        // ArrowDown opens the list, as on a select.
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" || menu.matches(":popover-open")) return
          event.preventDefault()
          menu.showPopover()
        }}
      >
        <span lang={tag(locale)} dir="ltr">
          {label(locale)}
        </span>
        {/* opencode.ai's chevron (its component/icon.tsx). */}
        <svg data-slot="chevron" width="8" height="6" viewBox="0 0 8 6" fill="none" aria-hidden="true">
          <path
            fill="currentColor"
            d="M4.00024 5.04041L7.37401 1.66663L6.66691 0.959525L4.00024 3.62619L1.33357 0.959525L0.626465 1.66663L4.00024 5.04041Z"
          />
        </svg>
      </button>
      <div ref={menu} id={menuId} popover="auto" data-slot="menu" aria-label={t("footer.language")} style={{ "position-anchor": anchor }}>
        <ul>
          <For each={LOCALES}>
            {(other) => (
              <li>
                <a href={route(other)} hreflang={tag(other)} lang={tag(other)} dir="ltr" aria-current={other === locale ? "true" : undefined}>
                  {label(other)}
                </a>
              </li>
            )}
          </For>
        </ul>
      </div>
    </div>
  )
}
