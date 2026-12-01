import { alternates, scripts } from "~/content/facts"
import { questions } from "~/content/faq"
import { platforms } from "~/content/install"
import { copy, samples } from "~/content/pages"
import { markdown } from "~/content/rich"
import { screenCopy } from "~/content/screens"
import { signs, ui } from "~/content/ui"

/**
 * Every string of the page that a language translates, by id: the English source of the translations
 * (src/i18n/locales/<code>.ts), gathered from src/content, where the English is written. An id is the path here,
 * joined by dots ("faq.free.answer"), and stays the same when the wording changes. A string is a template: it can
 * have `{{placeholders}}` (the numbers of content/numbers.ts, or a value the page gives), and rich copy is in the
 * Markdown subset of content/rich.ts.
 *
 * Not here, because no language translates them: names (OpenMono, OpenCode, GitHub, macOS, the weights' and the
 * widths' names), code, commands, the six scripts' sample lines, the grids and the "In use" screens.
 */
const page = copy.openmono
const rows = platforms.openmono

/** A row's steps, by name. */
const steps = <T extends Record<string, { text: string }>>(row: { steps: T }) =>
  Object.fromEntries(Object.entries(row.steps).map(([name, step]) => [name, step.text])) as { [K in keyof T]: string }

/** The second item of each entry: a label beside its value. */
const second = <T extends Record<string, readonly [string, string]>>(entries: T, at: 0 | 1) =>
  Object.fromEntries(Object.entries(entries).map(([name, entry]) => [name, entry[at]])) as { [K in keyof T]: string }

const tree = {
  meta: { title: page.title, description: page.description, imageAlt: page.imageAlt },
  skip: ui.skip,
  top: ui.top,
  hero: { about1: page.about[0], about2: page.about[1] },
  metric: ui.metric,
  count: second(page.counts, 0),
  weights: { title: ui.title.weights, text: page.sections.weights, ...samples.weights },
  widths: { title: ui.title.widths, text: page.sections.widths, ...samples.widths },
  ligatures: { title: ui.title.ligatures, text: page.sections.ligatures },
  alternates: {
    title: ui.title.alternates,
    text: page.sections.alternates,
    default: ui.alternates.default,
    cv01: alternates[0][2],
    cv02: alternates[1][2],
    cv03: alternates[2][2],
    cv04: alternates[3][2],
  },
  letters: { title: ui.title.letters, text: page.sections.letters },
  glyph: { ...ui.glyph, ...second(signs, 1) },
  characters: { title: ui.title.characters, text: page.sections.characters, logo: ui.characters.logo },
  // The scripts' names. Their sample lines stay as they are.
  script: {
    latin: scripts[0]![0],
    vietnamese: scripts[1]![0],
    ipa: scripts[2]![0],
    greek: scripts[3]![0],
    cyrillic: scripts[4]![0],
    armenian: scripts[5]![0],
  },
  inUse: { title: ui.title.inUse, ...ui.inUse },
  // The words of the "In use" screens: each has a slot, the most cells it may take (content/screens.ts).
  screen: screenCopy,
  nerd: { text: copy.nerd.lead },
  kinky: { text: copy.kinky.lead },
  try: { title: ui.title.try, ...ui.try },
  install: {
    title: ui.title.install,
    macos: steps(rows.macos),
    windows: steps(rows.windows),
    linux: steps(rows.linux),
    web: { name: rows.web.name, ...steps(rows.web) },
    editor: { name: rows.editor.name, ...steps(rows.editor) },
    terminal: { name: rows.terminal.name, ...steps(rows.terminal) },
  },
  copy: ui.copy,
  faq: { title: ui.title.faq, ...questions.openmono },
  footer: ui.footer,
  theme: ui.theme,
  view: ui.view,
  notFound: ui.notFound,
}

type Ids<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Ids<T[K], `${P}${K}.`>
}[keyof T & string]

/** The id of a string to translate. */
export type Id = Ids<typeof tree>

function flatten(node: unknown, prefix = ""): [string, string][] {
  if (typeof node === "string") return [[prefix, node]]
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) => flatten(value, prefix ? `${prefix}.${key}` : key))
}

// Kept as written: its line break is the text's own.
const verbatim: string[] = ["try.text" satisfies Id]

/**
 * The English: one template for each id. Each paragraph and each list item is on one line, however the source wraps
 * it, so a change of wrapping is not a change of text.
 */
export const source = Object.fromEntries(
  flatten(tree).map(([id, text]) => [id, verbatim.includes(id) ? text : markdown(text)]),
) as Record<Id, string>
