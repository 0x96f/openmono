import { alternates, characters, kinky, ligatures, metrics, nerd, styles, weights, widths, zipMegabytes } from "~/content/facts"

/**
 * The numbers the copy names. A number in the copy is never typed: `${n.styles} styles` writes "{{styles}} styles",
 * and each language fills the placeholder from the facts, in its own number format (3,527 in English, 3.527 in
 * German). The translations (src/i18n/locales) use the same placeholders.
 */
const facts = {
  styles,
  weights: weights.length,
  widths: widths.length,
  ligatures: ligatures.length,
  alternates: alternates.length,
  characters: characters.openmono,
  nerdCharacters: characters.nerd,
  icons: nerd.icons,
  iconSets: nerd.sets.length,
  nerdStyles: nerd.styles.length,
  kinkyLetters: kinky.letters.length,
  // The cell's width, in units of 1000: the Normal width's and the narrowest one's.
  cell: widths[0][2],
  narrowCell: widths[4][2],
  capHeight: metrics.capHeight,
  xHeight: metrics.xHeight,
  italicAngle: Number.parseFloat(metrics.italicAngle),
  // The Download button's zip, in megabytes.
  zipSize: zipMegabytes,
}

export type NumberName = keyof typeof facts

/** `n.styles` is "{{styles}}". */
export const n = Object.fromEntries(Object.keys(facts).map((name) => [name, `{{${name}}}`])) as Record<NumberName, string>

/** Every number as text, in a language's format (a BCP 47 tag). */
export function numbers(tag: string): Record<NumberName, string> {
  const format = new Intl.NumberFormat(tag)
  const text = Object.fromEntries(Object.entries(facts).map(([name, value]) => [name, format.format(value)])) as Record<NumberName, string>
  return { ...text, italicAngle: `${text.italicAngle}°` }
}

/** A template with its `{{placeholders}}` filled. One that has no value stays as written. */
export const interpolate = (template: string, values: Record<string, string>) =>
  template.replace(/\{\{(\w+)\}\}/g, (placeholder, name: string) => values[name] ?? placeholder)

const en = numbers("en")

/** A template as English text. */
export const english = (template: string) => interpolate(template, en)

/** Every string of a tree of copy as English text, in the same shape. */
export function englishCopy<T>(copy: T): T {
  if (typeof copy === "string") return english(copy) as T
  if (Array.isArray(copy)) return copy.map(englishCopy) as T
  if (typeof copy === "object" && copy !== null) return Object.fromEntries(Object.entries(copy).map(([key, value]) => [key, englishCopy(value)])) as T
  return copy
}
