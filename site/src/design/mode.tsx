import "./design.css"
import { createEffect, createSignal, For, onCleanup, onMount, Show } from "solid-js"
import { reconcile, unwrap } from "solid-js/store"
import { setEditStart } from "./copy"
import {
  choices,
  copyList,
  designOn,
  editing,
  isSetting,
  setChoices,
  setDesignOn,
  setEditing,
  settings,
  settingValue,
  type SettingKey,
} from "./state"

/**
 * Design mode, on the development server only: Ctrl+D turns it on and off, Escape turns it off. Hover a part of the
 * page that has options and step through them with the arrows on its outline. Click copy to edit it in place: Enter
 * keeps the new text as another option, Escape drops it. ⌘Z undoes the last change and ⇧⌘Z redoes it (Ctrl on
 * other systems). Choices are kept in this browser; "Copy choices" puts them on the clipboard as JSON, to move into the
 * code.
 */

const modeKey = "openmono-design-mode"
const choicesKey = "openmono-design-choices"
const selector = "[data-design], [data-design-copy]"

export default function DesignMode() {
  const [target, setTarget] = createSignal<HTMLElement>()
  const [box, setBox] = createSignal<DOMRect>()
  const [copied, setCopied] = createSignal(false)
  const [notice, setNotice] = createSignal<string>()
  let controls: HTMLDivElement | undefined

  // Undo and redo, for this visit: each change records the choices before it and what it was.
  type Snapshot = { choices: typeof choices; what: string }
  const past: Snapshot[] = []
  const future: Snapshot[] = []
  const snapshot = (what: string): Snapshot => ({ choices: structuredClone(unwrap(choices)), what })
  const record = (what: string, apply: () => void) => {
    past.push(snapshot(what))
    future.length = 0
    apply()
  }
  let noticeTimer = 0
  const announce = (text: string) => {
    setNotice(text)
    clearTimeout(noticeTimer)
    noticeTimer = window.setTimeout(() => setNotice(undefined), 1500)
  }
  const travel = (from: Snapshot[], to: Snapshot[], verb: string) => {
    const last = from.pop()
    if (!last) return announce(`Nothing to ${verb.toLowerCase()}`)
    to.push(snapshot(last.what))
    setChoices(reconcile(last.choices))
    announce(`${verb}: ${last.what}`)
  }

  onMount(() => {
    const saved = readJson(localStorage.getItem(choicesKey))
    if (saved && typeof saved === "object") setChoices(reconcile({ settings: {}, copy: {}, ...saved }))
    if (localStorage.getItem(modeKey) === "1") setDesignOn(true)

    const key = (event: KeyboardEvent) => {
      if (editing()) return
      if (event.key === "Escape" && designOn()) return setDesignOn(false)
      const undoKey = (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "z"
      if (designOn() && undoKey) {
        const field = (event.target as HTMLElement).closest?.("input, textarea, select, [contenteditable]")
        if (field) return
        event.preventDefault()
        return event.shiftKey ? travel(future, past, "Redid") : travel(past, future, "Undid")
      }
      if (designOn() && event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault()
        return step("palette", event.shiftKey ? -1 : 1)
      }
      if (designOn() && event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "y") {
        event.preventDefault()
        return travel(future, past, "Redid")
      }
      if (event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === "d") {
        event.preventDefault()
        setDesignOn(!designOn())
      }
    }
    const move = (event: PointerEvent) => {
      if (!designOn() || editing()) return
      if (controls?.contains(event.target as Node)) return
      const element = (event.target as Element).closest<HTMLElement>(selector)
      if (element) setTarget(element)
      else setTarget(undefined)
    }
    const click = (event: MouseEvent) => {
      if (!designOn() || editing()) return
      const element = (event.target as Element).closest<HTMLElement>("[data-design-copy]")
      if (!element || controls?.contains(element)) return
      event.preventDefault()
      setEditStart(element.innerText.trim())
      setEditing(element.dataset.designCopy)
    }
    document.addEventListener("keydown", key)
    document.addEventListener("pointermove", move)
    document.addEventListener("click", click, true)
    onCleanup(() => {
      document.removeEventListener("keydown", key)
      document.removeEventListener("pointermove", move)
      document.removeEventListener("click", click, true)
    })
  })

  // Saved and applied: each setting as data-d-<key> on <html>, styled in design.css.
  createEffect(() => {
    localStorage.setItem(choicesKey, JSON.stringify(choices))
    for (const key of Object.keys(settings) as SettingKey[])
      document.documentElement.setAttribute(`data-d-${key}`, settingValue(key))
  })
  createEffect(() => {
    localStorage.setItem(modeKey, designOn() ? "1" : "0")
    document.documentElement.toggleAttribute("data-design-on", designOn())
    if (!designOn()) setTarget(undefined)
  })

  // The outline follows its element through scrolling and layout changes.
  createEffect(() => {
    const element = target()
    if (!element) return setBox(undefined)
    let frame = 0
    const follow = () => {
      setBox(element.isConnected ? element.getBoundingClientRect() : undefined)
      frame = requestAnimationFrame(follow)
    }
    follow()
    onCleanup(() => cancelAnimationFrame(frame))
  })

  // Editing copy in place: Enter keeps the text, Escape or an empty field drops it, leaving the field keeps it.
  createEffect(() => {
    const id = editing()
    if (!id) return
    const field = () => document.querySelector<HTMLElement>(`[data-design-copy="${id}"][data-editing]`)
    const finish = (keep: boolean) => {
      const text = field()?.innerText.trim() ?? ""
      setEditing(undefined)
      if (!keep || !text) return
      const list = copyList(id)
      const known = list.indexOf(text)
      if (known === (choices.copy[id]?.index ?? 0)) return
      if (known > 0)
        return record("Copy choice", () => setChoices("copy", id, { index: known, added: choices.copy[id]?.added ?? [] }))
      const added = [...(choices.copy[id]?.added ?? []), text]
      record("Copy edit", () => setChoices("copy", id, { index: list.length, added }))
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault()
        finish(true)
      }
      if (event.key === "Escape") {
        event.preventDefault()
        finish(false)
      }
    }
    const blur = (event: FocusEvent) => {
      if ((event.target as HTMLElement).dataset?.editing !== undefined) finish(true)
    }
    document.addEventListener("keydown", key, true)
    document.addEventListener("focusout", blur)
    onCleanup(() => {
      document.removeEventListener("keydown", key, true)
      document.removeEventListener("focusout", blur)
    })
  })

  const settingKeys = () => (target()?.dataset.design ?? "").split(" ").filter(isSetting)
  const copyId = () => target()?.dataset.designCopy

  const step = (key: SettingKey, by: number) => {
    const count = settings[key].options.length
    record(settings[key].label, () => setChoices("settings", key, ((choices.settings[key] ?? 0) + by + count) % count))
  }
  const stepCopy = (id: string, by: number) => {
    const count = copyList(id).length
    const index = ((choices.copy[id]?.index ?? 0) + by + count) % count
    record("Copy choice", () => setChoices("copy", id, { index, added: choices.copy[id]?.added ?? [] }))
  }
  const removeCopy = (id: string) => {
    const choice = choices.copy[id]
    const builtIn = copyList(id).length - (choice?.added.length ?? 0)
    if (!choice || choice.index < builtIn) return
    const added = choice.added.filter((_, index) => index !== choice.index - builtIn)
    record("Removed copy", () => setChoices("copy", id, { index: 0, added }))
  }
  const isAdded = (id: string) => {
    const choice = choices.copy[id]
    return !!choice && choice.index >= copyList(id).length - choice.added.length
  }

  const copyChoices = async () => {
    await navigator.clipboard.writeText(JSON.stringify(choices, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const reset = () => record("Reset", () => setChoices(reconcile({ settings: {}, copy: {} })))

  return (
    <Show when={designOn()}>
      <div data-component="design-toast" role="status" aria-live="polite">
        <Show when={notice()}>{(text) => <span>{text()}</span>}</Show>
      </div>
      <div data-component="design-bar">
        <span>Design mode</span>
        <button type="button" onClick={() => step("palette", 1)} title="Page colours (Ctrl+K)">
          Colours: {settingValue("palette")}
        </button>
        <button type="button" onClick={copyChoices}>
          {copied() ? "Copied" : "Copy choices"}
        </button>
        <button type="button" onClick={reset}>
          Reset
        </button>
        <button type="button" onClick={() => setDesignOn(false)} aria-label="Close Design mode">
          ×
        </button>
      </div>
      <Show when={!editing() && box()}>
        {(rect) => (
          <>
            <div
              data-component="design-outline"
              style={{ top: `${rect().top}px`, left: `${rect().left}px`, width: `${rect().width}px`, height: `${rect().height}px` }}
            />
            <div
              ref={controls}
              data-component="design-controls"
              data-side={rect().top > 80 ? "above" : "below"}
              style={{
                left: `${Math.max(8, rect().right - 8)}px`,
                top: rect().top > 80 ? `${rect().top}px` : `${rect().bottom}px`,
              }}
            >
              <For each={settingKeys()}>
                {(key) => (
                  <div data-slot="control">
                    <button type="button" aria-label="Previous" onClick={() => step(key, -1)}>
                      ‹
                    </button>
                    <span data-slot="value">
                      <span data-slot="label">{settings[key].label}</span>
                      {settingValue(key)}
                      <span data-slot="count">
                        {(choices.settings[key] ?? 0) + 1}/{settings[key].options.length}
                      </span>
                    </span>
                    <button type="button" aria-label="Next" onClick={() => step(key, 1)}>
                      ›
                    </button>
                  </div>
                )}
              </For>
              <Show when={copyId()}>
                {(id) => (
                  <div data-slot="control">
                    <button type="button" aria-label="Previous" onClick={() => stepCopy(id(), -1)}>
                      ‹
                    </button>
                    <span data-slot="value">
                      <span data-slot="label">Copy</span>
                      {(choices.copy[id()]?.index ?? 0) === 0 ? "the page's own" : "option"}
                      <span data-slot="count">
                        {(choices.copy[id()]?.index ?? 0) + 1}/{copyList(id()).length}
                      </span>
                    </span>
                    <button type="button" aria-label="Next" onClick={() => stepCopy(id(), 1)}>
                      ›
                    </button>
                    <Show when={isAdded(id())}>
                      <button type="button" data-slot="remove" aria-label="Remove this option" onClick={() => removeCopy(id())}>
                        ×
                      </button>
                    </Show>
                  </div>
                )}
              </Show>
            </div>
          </>
        )}
      </Show>
    </Show>
  )
}

function readJson(raw: string | null): unknown {
  if (!raw) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}
