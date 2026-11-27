import { createSignal } from "solid-js"
import { createStore } from "solid-js/store"

/**
 * What pages read from Design mode (mode.tsx), a development tool: production never loads the mode, so every
 * setting stays at its first option and every copy is the page's own.
 *
 * Elements opt in with `data-design="<setting> <setting>"` (keys of `settings`, applied as `data-d-<setting>` on
 * <html> and styled in design.css) or through `<Copy id>` (options in `copyOptions`; new text typed in place is kept
 * as another option).
 */

export const settings = {
  theme: { label: "Theme", options: ["system", "light", "dark"] },
  palette: {
    label: "Colours",
    options: ["greys", "black and white", "black and yellow", "black and blue", "black and red", "black and pink", "black and green", "paper"],
  },
  accent: { label: "Accent", options: ["family", "grey"] },
  "hero-lines": { label: "Metric lines", options: ["all", "baseline", "none"] },
  "hero-size": { label: "Name size", options: ["fill", "large", "medium"] },
  "hero-align": { label: "Name align", options: ["start", "center"] },
  "hero-notes": { label: "Metric labels", options: ["names and values", "values", "none"] },
  "hero-hover": { label: "Hero hover", options: ["points and handles", "combs", "outlines", "off"] },
  "cell-marks": {
    label: "Cell marks",
    options: ["crosshairs and hovered cell", "crosshairs", "corner brackets", "hovered cell", "none"],
  },
  "comb-contours": { label: "Comb contours", options: ["outer only", "all"] },
  counts: {
    label: "Counts",
    options: ["row", "cells", "large", "none", "list", "list, large counts", "two-column list"],
  },
  "row-labels": { label: "Row labels", options: ["beside", "above"] },
  symbols: { label: "Symbols", options: ["grid", "line"] },
  "example-tabs": { label: "Example tabs", options: ["text", "boxed"] },
  "motion-style": { label: "Motion style", options: ["shades", "shape", "blocks", "lines", "ascii", "braille"] },
  footer: { label: "Footer", options: ["columns", "list and wordmark", "sentence"] },
  heads: { label: "Section titles", options: ["small", "large"] },
  spacing: { label: "Section spacing", options: ["regular", "compact", "airy"] },
} satisfies Record<string, { label: string; options: string[] }>

export type SettingKey = keyof typeof settings

export const isSetting = (key: string): key is SettingKey => key in settings

/** Alternatives to a page's own copy, by id (`<family>.<id>`). The page's own text is always option 1. */
export const copyOptions: Record<string, string[]> = {
  "openmono.lead": [
    "A monospace family for code and terminals. Ninety styles, one cell.",
    "Every character in the same cell. Nine weights, five widths, upright and italic.",
    "The open source code font from OpenCode. Free for anything.",
  ],
  "nerd.lead": [
    "OpenMono for the terminal, with 10,876 icons, each in one cell.",
    "Every box holds a sign. Prompts, git, file lists and status bars, in one font.",
  ],
  "kinky.lead": [
    "OpenMono, but eleven letters get a kink.",
    "Straight face, crooked tail. Eleven letters with a turn in them.",
  ],
}

type CopyChoice = { index: number; added: string[] }

export const [designOn, setDesignOn] = createSignal(false)
export const [editing, setEditing] = createSignal<string>()
export const [choices, setChoices] = createStore<{
  settings: Partial<Record<SettingKey, number>>
  copy: Record<string, CopyChoice>
}>({ settings: {}, copy: {} })

/** Every option for a copy id: the page's own (undefined here), the built-in alternatives, then the typed ones. */
export const copyList = (id: string) => [undefined, ...(copyOptions[id] ?? []), ...(choices.copy[id]?.added ?? [])]

/** The chosen text for a copy id, or undefined for the page's own. */
export const chosenCopy = (id: string) => {
  if (!import.meta.env.DEV) return undefined
  return copyList(id)[choices.copy[id]?.index ?? 0]
}

export const settingValue = (key: SettingKey) => settings[key].options[choices.settings[key] ?? 0]
