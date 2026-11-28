// Checks the translations (src/i18n/locales/<code>.ts) against the English (source.ts). From site/:
//
//   bun run i18n                 every language, one line each
//   bun run i18n de              one language: its errors, then each string still to translate with its English
//   bun run i18n de --stamp      records the English each of its strings was translated from (stamps/de.json)
//   bun run i18n --english       every id with its English, as the body of a translation file
//
// Errors (exit 1, and test/i18n.test.ts fails): an id the English doesn't have, and a translation whose
// {{placeholders}}, links, `code` spans, paragraphs and lists, names or figures differ from the English. A figure
// must come from a placeholder: one typed into a translation is an error unless the English types the same one.
// The words of the "In use" screens (ids under `screen.`) must also fit their slots (src/content/screens.ts): a
// string wider than its slot is an error, and so is a row of a screen, in any layout, that no longer ends on its
// column once the screens are built in the language.
// Listed, not errors: strings with no translation (the page shows the English) and strings whose English changed
// since they were translated (the page keeps the translation). A stamp is a hash of the English a string was
// translated from; --stamp records it for every translated string, so run it when a language's list is empty.
import path from "node:path"
import { layoutNames, screensFor, width, type Screen } from "~/components/screens"
import { interpolate } from "~/content/numbers"
import { parse } from "~/content/rich"
import { slots, slotValues } from "~/content/screens"
import { TRANSLATED, type Locale } from "~/lib/language"
import { translator, type Translation } from "~/i18n"
import { source, type Id } from "./source"

type Report = {
  locale: Locale
  errors: string[]
  untranslated: Id[]
  stale: Id[]
  stamps: Record<string, string>
}

const stampDir = path.join(import.meta.dir, "stamps")
const ids = Object.keys(source) as Id[]

/** Names no language translates: one the English has must be in the translation, as written. */
export const names = [
  "OpenMono",
  "OpenMono Nerd",
  "OpenMono Kinky",
  "OpenCode",
  "OpenTUI",
  "Anomaly",
  "Iosevka",
  "Punch",
  "SIL Open Font License",
  "Nerd Fonts",
  "GitHub",
  "VS Code",
  "Ghostty",
  "Font Book",
  "TTF",
  "WOFF2",
  "CSS",
]

const hash = (text: string) => Bun.hash(text).toString(36)

/** Every check for one language. `stamps` is what --stamp would write. */
export async function checkLocale(locale: Exclude<Locale, "en">): Promise<Report> {
  const translation: Translation = (await import(`./locales/${locale}.ts`)).default
  const file = Bun.file(path.join(stampDir, `${locale}.json`))
  const stamps: Record<string, string> = (await file.exists()) ? await file.json() : {}
  const report: Report = { locale, errors: [], untranslated: [], stale: [], stamps: {} }

  Object.keys(translation)
    .filter((id) => !(id in source))
    .forEach((id) => report.errors.push(`${id}: not an id of the English (src/i18n/source.ts)`))
  for (const id of ids) {
    const value = translation[id]
    if (value === undefined) {
      report.untranslated.push(id)
      continue
    }
    report.errors.push(...mismatches(id, source[id], value), ...slotErrors(id, value))
    report.stamps[id] = hash(source[id])
    if (stamps[id] && stamps[id] !== hash(source[id])) report.stale.push(id)
  }
  report.errors.push(...screenErrors(locale, translation))
  return report
}

/** A screen's string against its slot: the most cells it may take, and no markup of the screens. */
export function slotErrors(id: string, value: string) {
  if (!id.startsWith("screen.")) return []
  const errors = /[〔〕]/.test(value) ? [`${id}: 〔 and 〕 are the screens' own marks, not for a translation`] : []
  const slot = slots[id.slice("screen.".length)]
  const cells = width(interpolate(value, slotValues), "mono")
  if (slot !== undefined && cells > slot) errors.push(`${id}: ${cells} cells, its slot is ${slot} (${JSON.stringify(value)})`)
  return errors
}

/**
 * Every screen of the page built in the language, in every layout, with each answer to Enter: no row may be wider
 * than the screen, and a row the English fills to the screen's edge (or to its 2-cell margin) may not end after it.
 */
export function screenErrors(locale: Locale, translation: Translation) {
  const t = translator(locale, translation)
  const built = screensFor(t).openmono
  const english = screensFor(translator("en")).openmono
  const errors: string[] = []
  const rowsOf = (screen: Screen) => [
    ...screen.lines,
    ...(screen.input?.reply("hello", slotValues.font) ?? []),
    ...(screen.enter?.reply("hello", slotValues.font) ?? []),
  ]
  for (const layout of layoutNames) {
    built[layout].forEach((screen, index) => {
      const other = english[layout][index]
      if (!other) return
      const cols = screen.cols ?? 0
      const want = rowsOf(other)
      rowsOf(screen).forEach((row, at) => {
        // The clock in the log's answer changes between the two builds: only the widths are compared.
        const cells = width(row, screen.cells)
        const usual = width(want[at] ?? "", other.cells)
        const where = `screen ${other.name}, ${layout} layout (${cols} cells), row ${at + 1}`
        if (cells > cols) errors.push(`${where}: ${cells} cells wide: ${JSON.stringify(row.replace(/〔[\w-]+ |〕/g, ""))}`)
        else if (!screen.fromRight && usual >= cols - 2 && cells > usual) errors.push(`${where}: ends at cell ${cells}, the English ends at ${usual}: ${JSON.stringify(row.replace(/〔[\w-]+ |〕/g, ""))}`)
      })
      if (!screen.fromRight) return
      // The author and the time are placed from the right: the authors start on one cell, a space after the
      // subject, so no subject runs into them.
      const starts = screen.lines.flatMap((row) => {
        const match = /〔b [^〕]*〕 〔d [^〕]*〕$/.exec(row)
        return match ? [{ at: width(row.slice(0, match.index), screen.cells), row, parted: row.slice(0, match.index).endsWith(" ") }] : []
      })
      const column = Math.min(...starts.map((start) => start.at))
      for (const start of starts)
        if (start.at !== column || !start.parted)
          errors.push(`screen ${other.name}, ${layout} layout (${cols} cells): the subject runs into the author's column (cell ${column + 1}): ${JSON.stringify(start.row.replace(/〔[\w-]+ |〕/g, ""))}`)
    })
  }
  // The Motion screen's foot is one row: the angles (or the answer to Enter), then the key hints.
  const cells = (id: Parameters<typeof t>[0]) => width(t(id, slotValues), "mono")
  const hints = cells("screen.motion.drag") + cells("screen.motion.spin") + cells("screen.motion.turn") + cells("screen.motion.axes") + cells("screen.motion.mode") + cells("screen.motion.reset") + 20
  const short = cells("screen.motion.dragShort") + cells("screen.motion.spinShort") + cells("screen.motion.axesShort") + cells("screen.motion.resetShort") + 9
  const note = cells("screen.motion.free") + 3 + cells("screen.motion.download")
  // The long hints must fit the narrowest layout that shows them, 88 cells, and the short ones 40.
  if (27 + 2 + hints > 88) errors.push(`screen Motion, medium layout: the key hints (screen.motion.drag to .reset) take ${hints} cells, 59 fit beside the angles`)
  if (note + 2 + hints > 88) errors.push(`screen Motion, medium layout: the answer to Enter (screen.motion.free, .download) and the key hints take ${note + 2 + hints} cells of 88`)
  if (11 + 2 + short > 40) errors.push(`screen Motion, compact layout: the key hints (screen.motion.dragShort to .resetShort) take ${short} cells, 27 fit beside the angles`)
  if (note > 40) errors.push(`screen Motion, compact layout: the answer to Enter (screen.motion.free, .download) takes ${note} cells of 40`)
  return errors
}

/** The parts of a string a translation must keep exactly. */
export function tokens(text: string) {
  const blocks = parse(text)
  // The prose alone: no placeholders, code or addresses, where a typed figure would be the copy's own.
  const prose = text
    .replace(/`[^`]+`/g, " ")
    .replace(/\]\([^)]+\)/g, "] ")
    .replace(/\{\{\w+\}\}/g, " ")
  return {
    placeholders: [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]!).toSorted(),
    links: [...text.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]!).toSorted(),
    code: [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]!).toSorted(),
    blocks: blocks.map((block) => (block.type === "list" ? `list of ${block.items.length}` : "paragraph")),
    bold: [String([...text.matchAll(/\*\*[^*]+\*\*/g)].length)],
    lines: [String(text.split("\n").length)],
    figures: [...prose.matchAll(/\d+(?:[.,\u00a0\u202f]\d+)*/g)].map((match) => match[0].replace(/\D/g, "")),
    names: names.filter((name) => prose.includes(name)),
  }
}

export function mismatches(id: string, english: string, value: string) {
  const want = tokens(english)
  const have = tokens(value)
  const errors = (["placeholders", "links", "code", "blocks", "bold"] as const)
    .filter((kind) => want[kind].join("\n") !== have[kind].join("\n"))
    .map((kind) => `${id}: ${kind} ${JSON.stringify(have[kind])}, the English has ${JSON.stringify(want[kind])}`)
  // A line break counts only where the text is not rich copy: there a break is a space.
  if (want.blocks.length === 1 && want.lines[0] !== "1" && want.lines[0] !== have.lines[0])
    errors.push(`${id}: ${have.lines[0]} lines, the English has ${want.lines[0]}`)
  const typed = have.figures.filter((figure) => !want.figures.includes(figure))
  if (typed.length) errors.push(`${id}: typed figures ${JSON.stringify(typed)}: a number comes from a {{placeholder}} of the English, or is written as a word`)
  const lost = want.names.filter((name) => !have.names.includes(name))
  if (lost.length) errors.push(`${id}: names ${JSON.stringify(lost)} are not in the translation as written`)
  return errors
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  if (args.includes("--english")) {
    // A screen's string has its slot after it, as a comment.
    const slot = (id: Id) => (id.startsWith("screen.") && slots[id.slice(7)] ? ` // at most ${slots[id.slice(7)]} cells` : "")
    console.log(ids.map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(source[id])},${slot(id)}`).join("\n"))
    process.exit(0)
  }
  const stamp = args.includes("--stamp")
  const asked = args.filter((arg) => !arg.startsWith("--"))
  const unknown = asked.filter((arg) => !(TRANSLATED as readonly string[]).includes(arg))
  if (unknown.length) {
    console.error(`unknown language ${unknown.join(", ")}; use one of ${TRANSLATED.join(" ")}`)
    process.exit(2)
  }
  const locales = (asked.length ? asked : TRANSLATED) as Exclude<Locale, "en">[]
  const reports = await Promise.all(locales.map(checkLocale))
  for (const report of reports) {
    console.log(
      `${report.locale}: ${report.errors.length} errors, ${report.untranslated.length} of ${ids.length} untranslated, ${report.stale.length} changed in English`,
    )
    report.errors.forEach((line) => console.log(`  error  ${line}`))
    if (asked.length) {
      // A screen's string says its slot: the most cells the translation may take.
      const slot = (id: Id) => (slots[id.replace(/^screen\./, "")] && id.startsWith("screen.") ? `, at most ${slots[id.slice(7)]} cells` : "")
      report.untranslated.forEach((id) => console.log(`  todo   ${id} (untranslated${slot(id)})\n         ${JSON.stringify(source[id])}`))
      report.stale.forEach((id) => console.log(`  todo   ${id} (English changed${slot(id)})\n         ${JSON.stringify(source[id])}`))
    }
    if (stamp && !report.errors.length)
      await Bun.write(path.join(stampDir, `${report.locale}.json`), `${JSON.stringify(sortKeys(report.stamps), null, 2)}\n`)
  }
  if (reports.some((report) => report.errors.length)) process.exit(1)
}

function sortKeys(record: Record<string, string>) {
  return Object.fromEntries(Object.entries(record).toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
}
