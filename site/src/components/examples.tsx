import { createSignal, For, Index, type JSX, onCleanup, onMount, Show } from "solid-js"
import { useI18n } from "~/components/i18n"
import { Motion } from "~/components/motion"
import { downloadUrl, fontName } from "~/lib/download"
import { cols, fit, type Input, type LayoutName, layoutNames, type Node, parse, plain, rows, type Screen, width } from "~/components/screens"

/**
 * "In use": a row of tabs over one terminal pane, each tab a screen drawn in text (screens.tsx). The tabs follow the
 * tab pattern: arrow keys, Home and End move between them and open the one they reach. Opening a tab draws its lines
 * in from the left, one after the other, unless the reader asks for reduced motion. A screen with an input can be
 * typed into (Pane).
 *
 * Every screen comes in four layouts with one column count each (screens.tsx, `layouts`), so the text is one size
 * across the tabs: 112 columns, 88, and the phone's content on 60 and on 40. All are in the page's HTML and a
 * container query shows one (app.css), so the right one is there before the first paint; each keeps its own state.
 */
export function Examples(props: { id: string; title: string; screens: Record<LayoutName, Screen[]> }) {
  const { t } = useI18n()
  const [selected, setSelected] = createSignal(0)
  const [opened, setOpened] = createSignal(false)
  const tabs: HTMLButtonElement[] = []
  const focus: Partial<Record<LayoutName, () => void>> = {}
  const layouts: Partial<Record<LayoutName, HTMLDivElement>> = {}
  let list: HTMLDivElement | undefined
  const count = () => props.screens.wide.length
  // Into the layout on show.
  const focusPane = () => {
    const shown = layoutNames.find((name) => layouts[name] && getComputedStyle(layouts[name]).display !== "none")
    if (shown) focus[shown]?.()
  }
  const open = (index: number, focusTab = true) => {
    const next = (index + count()) % count()
    setOpened(true)
    setSelected(next)
    const tab = tabs[next]
    if (focusTab) tab?.focus({ preventScroll: true })
    // The row of tabs scrolls sideways on a phone: bring the chosen one into view there, and only there, clear of
    // the row's faded ends (3rem, app.css). At the row's ends the scroll stops short, where that end has no fade.
    if (tab && list) {
      const fade = 3 * parseFloat(getComputedStyle(document.documentElement).fontSize)
      const start = tab.offsetLeft - list.offsetLeft - fade
      const end = tab.offsetLeft - list.offsetLeft + tab.offsetWidth + fade
      if (start < list.scrollLeft) list.scrollLeft = start
      if (end > list.scrollLeft + list.clientWidth) list.scrollLeft = end - list.clientWidth
    }
  }
  const key = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowRight: selected() + 1,
      ArrowLeft: selected() - 1,
      Home: 0,
      End: count() - 1,
    }
    const target = moves[event.key]
    if (target === undefined) return
    event.preventDefault()
    open(target)
  }

  // Type to start: with the pane mostly on screen and nothing that takes text focused (the page itself, or a tab), a
  // printable key focuses the screen and the key lands there, as if the pane had been clicked first. Focus never
  // moves on scroll, so Space, the arrows and the page keys still scroll past the section. "m" and the "d" after it
  // are the Markdown view's keys (lib/view.ts), so they are left to it.
  let section: HTMLElement | undefined
  onMount(() => {
    let last = { key: "", time: 0 }
    const type = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const after = last.key === "m" && event.timeStamp - last.time < 600
      last = { key, time: event.timeStamp }
      if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return
      if ([...event.key].length !== 1 || event.key === " " || key === "m" || (key === "d" && after)) return
      const active = document.activeElement
      const free = !active || active === document.body || active === document.documentElement
      const tab = active instanceof HTMLElement && active.closest('[role="tablist"]') && section?.contains(active)
      if (!free && !tab) return
      const pane = [...(section?.querySelectorAll<HTMLElement>(".screen") ?? [])].find((item) => item.offsetParent)
      if (!pane?.matches("[data-typable], [data-editable]")) return
      const box = pane.getBoundingClientRect()
      const seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0)
      if (seen < 0.6 * Math.min(box.height, window.innerHeight)) return
      // Not prevented: focus moves before the key is typed, so the character goes into the screen.
      focusPane()
    }
    document.addEventListener("keydown", type)
    onCleanup(() => document.removeEventListener("keydown", type))
  })

  // A tap on a tab opens it and leaves focus there, so a phone doesn't raise its keyboard; a click with a mouse, or
  // Enter or Space, puts the caret in the screen.
  let pointer = ""

  const panes = (layout: LayoutName) => {
    const id = `${props.id}-pane-${layout}`
    return (
      <div ref={(element) => (layouts[layout] = element)} class="examples-layout" data-layout={layout}>
        <Show when={props.screens[layout][selected()]} keyed>
          {(screen) => (
            <Show
              when={!screen.motion}
              fallback={
                <Motion
                  screen={screen}
                  id={id}
                  tab={`${props.id}-tab-${selected()}`}
                  ready={(fn) => (focus[layout] = fn)}
                />
              }
            >
              <Pane
                screen={screen}
                id={id}
                tab={`${props.id}-tab-${selected()}`}
                opened={opened()}
                ready={(fn) => (focus[layout] = fn)}
                open={(name) => {
                  const index = props.screens[layout].findIndex((item) => item.name === name)
                  if (index === -1) return false
                  open(index, false)
                  requestAnimationFrame(focusPane)
                  return true
                }}
              />
            </Show>
          )}
        </Show>
      </div>
    )
  }

  return (
    // No heading: the screens speak for themselves. The title still names the section for assistive technology.
    <section ref={section} id={props.id} aria-label={props.title}>
      <div class="examples" data-design="example-tabs">
        <div ref={list} class="example-tabs" role="tablist" aria-label={t("inUse.tabs")} onKeyDown={key}>
          <For each={props.screens.wide}>
            {(screen, index) => (
              <button
                ref={(element) => (tabs[index()] = element)}
                id={`${props.id}-tab-${index()}`}
                type="button"
                role="tab"
                aria-selected={selected() === index() ? "true" : "false"}
                aria-controls={layoutNames.map((name) => `${props.id}-pane-${name}`).join(" ")}
                tabindex={selected() === index() ? 0 : -1}
                onPointerDown={(event) => (pointer = event.pointerType)}
                onClick={() => {
                  // A click, or Enter or Space on the tab, opens it and puts the caret in its screen; a tap opens it
                  // only. The arrow keys only move between the tabs.
                  const touch = pointer === "touch" || pointer === "pen"
                  pointer = ""
                  open(index(), touch)
                  if (!touch) requestAnimationFrame(focusPane)
                }}
              >
                {screen.name}
              </button>
            )}
          </For>
        </div>
        <For each={layoutNames}>{(name) => panes(name)}</For>
      </div>
    </section>
  )
}

/**
 * One screen. With an input, clicking the pane (or tabbing to it) focuses a visually hidden text field whose value
 * and caret are drawn on the input's line in the screen's own colours, with a block cursor; Enter does what the
 * screen would: a shell answers, psql runs or continues the query, OpenCode adds the message, the editor breaks the
 * line. Keys typed here stay here, so the page's own shortcuts don't fire. A new tab starts the screen afresh.
 */
function Pane(props: {
  screen: Screen
  id: string
  tab: string
  opened: boolean
  open: (name: string) => boolean
  ready?: (focus: () => void) => void
}) {
  const { t } = useI18n()
  const input = props.screen.input
  const cells = props.screen.cells
  const [lines, setLines] = createSignal(props.screen.lines)
  const [at, setAt] = createSignal(input?.line ?? -1)
  const [before, setBefore] = createSignal(input?.before ?? "")
  const [lead, setLead] = createSignal(input?.lead ?? "")
  const [value, setValue] = createSignal(input?.value ?? "")
  const [caret, setCaret] = createSignal((input?.value ?? "").length)
  const [focused, setFocused] = createSignal(false)
  // A screen without an input is typed over directly, except on a touch screen: there a text under 16px would make
  // the browser zoom in on it, so it is not editable.
  const [editable, setEditable] = createSignal(!input)
  const [away, setAway] = createSignal(false)
  let field: HTMLInputElement | undefined
  let pane: HTMLDivElement | undefined
  let text: HTMLPreElement | undefined

  onMount(() => {
    if (matchMedia("(pointer: coarse)").matches) setEditable(false)
    // The cursor stops blinking while the screen is out of sight.
    if (!pane) return
    const observer = new IntersectionObserver((entries) => setAway(!entries.some((entry) => entry.isIntersecting)))
    observer.observe(pane)
    onCleanup(() => observer.disconnect())
  })

  // A tab click puts the caret in the screen: on its input, or at the end of its last line with text.
  props.ready?.(() => {
    if (field) return field.focus({ preventScroll: true })
    if (!text || !editable()) return
    text.focus({ preventScroll: true })
    const last = [...text.querySelectorAll(".line")].reverse().find((line) => line.textContent?.trim())
    if (!last) return
    const range = document.createRange()
    range.selectNodeContents(last)
    range.collapse(false)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
  })

  const span = props.screen.cols ?? cols
  const room = () => (input?.width ?? span - width(before(), cells)) - width(lead(), cells) - 1
  const sync = () => {
    if (!field) return
    const text = [...field.value].filter((char) => printable.test(char)).join("").slice(0, Math.max(0, room()))
    if (text !== field.value) field.value = text
    setValue(text)
    setCaret(field.selectionStart ?? text.length)
  }
  const reset = (next = "") => {
    setValue(next)
    setCaret(0)
    if (field) {
      field.value = next
      field.setSelectionRange(0, 0)
    }
  }
  const scroll = () => requestAnimationFrame(() => pane && (pane.scrollTop = pane.scrollHeight))

  // Enter: the screen answers in its own voice (screens.tsx), with the font's download in the answer.
  const submit = () => {
    if (!input) return
    const typed = value().trim()
    const all = lines()
    const index = at()
    const reply = typed ? input.reply(typed, fontName()) : []
    if (input.kind === "opencode") {
      if (!typed) return
      const message = ["", ...wrap(typed, span - 9, cells), ""].map((text) => `  〔raised 〔b ┃〕  ${fit(text, span - 7, cells)}〕`)
      const added = [...message, "", ...reply]
      setLines([...all.slice(0, index - 1), ...added, ...all.slice(index - 1)])
      setAt(index + added.length)
      reset()
      return scroll()
    }
    if (input.kind === "editor") {
      if (!typed) return
      // The message goes on the command line, an empty row under the status line; the status line and the empty row
      // above it move up over two ~ rows.
      const last = all.length - 1
      const status = props.screen.lines[props.screen.lines.length - 1] ?? ""
      const message = reply[0] ?? ""
      setLines(all[last] === status ? [...all.slice(0, last - 3), "", status, "", message] : [...all.slice(0, last), message])
      return
    }
    // A shell or psql: the line as typed, the answer, then a new prompt.
    const added = [before() + value(), ...reply]
    setLines(settle([...all.slice(0, index), ...added, "", ...all.slice(index + 1)], index + added.length, added.length))
    setAt(index + added.length)
    setBefore(input.before)
    reset()
    scroll()
  }

  const key = (event: KeyboardEvent) => {
    event.stopPropagation()
    if (event.key === "Enter") {
      event.preventDefault()
      return submit()
    }
    if (event.key === "Escape") return field?.blur()
    requestAnimationFrame(sync)
  }

  return (
    <div
      ref={pane}
      id={props.id}
      class="screen"
      role="tabpanel"
      tabindex="-1"
      aria-labelledby={props.tab}
      data-scheme={props.screen.scheme}
      data-opened={props.opened ? "" : undefined}
      data-focused={focused() ? "" : undefined}
      data-away={away() ? "" : undefined}
      data-typable={input ? "" : undefined}
      data-editable={editable() ? "" : undefined}
      style={{ "--cols": span, "--rows": rows }}
      onClick={() => {
        if (window.getSelection()?.toString()) return
        field?.focus({ preventScroll: true })
      }}
    >
      <span class="visually-hidden">{props.screen.label}</span>
      <Show when={input}>
        <input
          ref={field}
          class="screen-field"
          type="text"
          value={value()}
          autocomplete="off"
          autocapitalize="off"
          spellcheck={false}
          enterkeyhint={input?.kind === "editor" ? "enter" : "send"}
          style={{ top: `calc(${at() + 1} * var(--line))` }}
          aria-label={t("inUse.type", { name: props.screen.name })}
          onInput={sync}
          onSelect={sync}
          on:keydown={key}
          onFocus={() => {
            setFocused(true)
            sync()
          }}
          onBlur={() => setFocused(false)}
        />
      </Show>
      <pre
        ref={text}
        contenteditable={editable() ? "plaintext-only" : undefined}
        role={editable() ? "textbox" : undefined}
        aria-multiline={editable() ? "true" : undefined}
        aria-label={editable() ? t("inUse.type", { name: props.screen.name }) : undefined}
        spellcheck={false}
        autocorrect="off"
        autocapitalize="off"
        on:keydown={(event: KeyboardEvent) => {
          // Keys typed here stay here; Enter would add a row inside a row, so the screen keeps its 24.
          event.stopPropagation()
          if (event.key === "Escape") text?.blur()
          if (event.key !== "Enter") return
          event.preventDefault()
          // Enter rewrites the screen's answering row (its footer or header) in its own voice, or adds one below.
          const enter = props.screen.enter
          if (!enter) return
          const row = enter.reply(text?.textContent ?? "", fontName())[0] ?? ""
          const all = lines()
          if (!enter.below) return setLines(all.map((line, index) => (index === enter.line ? row : line)))
          // The answer is a new last row: the footer moves up over two empty rows, an empty row between the two.
          const footer = props.screen.lines[enter.line] ?? ""
          setLines(all[enter.line] === footer ? [...all.slice(0, -3), footer, "", row] : [...all.slice(0, -1), row])
          // The caret goes back to the footer, where it started.
          const line = text?.querySelectorAll(".line")[all.length - 3]
          if (line) window.getSelection()?.collapse(line, line.childNodes.length)
        }}
      >
        <Index each={lines()}>
          {(line, index) => (
            <span class="line" style={{ "--i": index }}>
              <Show when={index === at() && input} fallback={<For each={parse(line())}>{draw}</For>}>
                {(spec) => (
                  <InputLine
                    spec={spec()}
                    before={before()}
                    lead={lead()}
                    value={value()}
                    caret={caret()}
                    cells={cells}
                  />
                )}
              </Show>
            </span>
          )}
        </Index>
      </pre>
    </div>
  )
}

/** The input's line: what comes before it, then the typed text with the block cursor at the caret, then the rest. */
function InputLine(props: { spec: Input; before: string; lead: string; value: string; caret: number; cells: "mono" | "nerd" }) {
  const typed = () => [...props.value]
  const pad = () =>
    props.spec.width === undefined
      ? ""
      : " ".repeat(Math.max(0, props.spec.width - width(props.lead, props.cells) - width(props.value, props.cells) - 1))
  const body = () => (
    <>
      <For each={parse(props.lead)}>{draw}</For>
      {typed().slice(0, props.caret).join("")}
      <span class="t-cursor">{typed()[props.caret] ?? " "}</span>
      {typed()
        .slice(props.caret + 1)
        .join("")}
      {pad()}
    </>
  )
  return (
    <>
      <For each={parse(props.before)}>{draw}</For>
      <Show when={props.spec.bg} fallback={body()}>
        {(bg) => <span class={`t-${bg()}`}>{body()}</span>}
      </Show>
      <For each={parse(props.spec.after ?? "")}>{draw}</For>
    </>
  )
}

function draw(node: Node): JSX.Element {
  if (typeof node === "string") return node
  // The download: a real link, also where the screen is typed over directly.
  if (node.key === "link")
    return (
      <a class="t-link" href={downloadUrl()} contenteditable="false">
        <For each={node.children}>{draw}</For>
      </a>
    )
  return (
    <span class={`t-${node.key}`}>
      <For each={node.children}>{draw}</For>
    </span>
  )
}

// What the visitor can type: the characters every family has.
const printable = /[\u0020-\u007e\u00a0-\u017f]/

/** Lines after `index` that are blank (or an editor's ~) give way to `count` new ones, so the screen keeps its size. */
function settle(lines: string[], index: number, count: number) {
  const out = [...lines]
  const spare = (line: string) => /^\s*~?\s*$/.test(plain(line))
  for (let removed = 0, cursor = out.length - 1; removed < count && cursor > index; cursor--) {
    if (!spare(out[cursor] ?? "")) continue
    out.splice(cursor, 1)
    removed++
  }
  return out
}

function wrap(text: string, size: number, cells: "mono" | "nerd") {
  return text.split(" ").reduce<string[]>(
    (out, word) => {
      const last = out[out.length - 1] ?? ""
      if (width(last ? `${last} ${word}` : word, cells) <= size) return [...out.slice(0, -1), last ? `${last} ${word}` : word]
      return [...out, word.slice(0, size)]
    },
    [""],
  )
}
