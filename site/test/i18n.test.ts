// The translations (src/i18n/locales) against the English (src/i18n/source.ts). A translation that breaks a rule of
// src/i18n/check.ts fails; strings that are not translated yet, or whose English changed, are only listed.
import { describe, expect, test } from "bun:test"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { layoutNames, layouts, plain, screensFor, width } from "~/components/screens"
import { numbers } from "~/content/numbers"
import { translator } from "~/i18n"
import { slots } from "~/content/screens"
import { checkLocale, mismatches, screenErrors, slotErrors } from "~/i18n/check"
import { source } from "~/i18n/source"
import { LOCALES, TRANSLATED, english, label, route, tag } from "~/lib/language"

const root = path.join(import.meta.dir, "..")

describe("the languages", () => {
  test("each has a name, a tag, an address and a translation file", () => {
    for (const locale of LOCALES) {
      expect(label(locale)).toBeTruthy()
      expect(english(locale)).toBeTruthy()
      expect(() => new Intl.NumberFormat(tag(locale))).not.toThrow()
      expect(route(locale)).toBe(locale === "en" ? "/" : `/${locale}`)
    }
    for (const locale of TRANSLATED) expect(existsSync(path.join(root, "src", "i18n", "locales", `${locale}.ts`))).toBe(true)
  })

  test("the numbers are in each language's format", () => {
    expect(numbers("en").characters).toBe("3,527")
    expect(numbers("de").characters).toBe("3.527")
    expect(numbers("de").italicAngle).toBe("11,8°")
    expect(translator("en")("ligatures.text")).toBe("55 code ligatures, on by default.")
    expect(translator("de", { "ligatures.text": "{{ligatures}} Code-Ligaturen, standardmäßig an." })("ligatures.text")).toBe("55 Code-Ligaturen, standardmäßig an.")
  })

  test("a string without a translation shows the English", () => {
    expect(translator("de", {})("weights.title")).toBe("Weights")
    expect(translator("de", { "weights.title": "Strichstärken" })("weights.title")).toBe("Strichstärken")
  })
})

describe("the pages", () => {
  const read = (file: string) => readFileSync(path.join(root, file), "utf8")

  test("one is prerendered for each language, at its own address", () => {
    expect(read("vite.config.ts")).toContain("routes: LOCALES.map(route)")
    expect(read("src/routes/[locale].tsx")).toContain("TRANSLATED.find")
    expect(read("src/i18n/server.ts")).toContain('import.meta.glob<{ default: Translation }>("./locales/*.ts", { eager: true })')
  })

  test("the head names the language, the page's own address and every other language's", () => {
    const head = read("src/entry-server.tsx")
    for (const part of ["<html lang={tag(locale)}", 'rel="canonical" href={pageUrl(locale)}', "hreflang={tag(other)} href={pageUrl(other)}", 'hreflang="x-default" href={pageUrl("en")}'])
      expect(head).toContain(part)
  })

  test("a page's scripts carry no language but English", () => {
    // Only the server loads every language (entry-server.tsx); the page's own are in its document (i18n/registry.ts).
    const loaders = ["src/entry-server.tsx"]
    for (const file of new Bun.Glob("src/**/*.{ts,tsx}").scanSync(root)) {
      if (file.startsWith("src/i18n/locales/") || file === "src/i18n/check.ts" || file === "src/i18n/server.ts") continue
      const text = read(file)
      expect([file, /(from|import\(|glob[^(]*\()\s*["'`][^"'`]*locales\//.test(text)]).toEqual([file, false])
      expect([file, text.includes("~/i18n/server") && !loaders.includes(file)]).toEqual([file, false])
    }
  })
})

describe("the check", () => {
  test("it finds what a translation must keep", () => {
    expect(mismatches("x", "The {{ligatures}} ligatures are in `calt`.", "Die {{ligatures}} Ligaturen stecken in `calt`.")).toEqual([])
    expect(mismatches("x", "The {{ligatures}} ligatures are in `calt`.", "Die 55 Ligaturen stecken in `clat`.")).toHaveLength(3)
    expect(mismatches("x", "[Anomaly](https://anoma.ly) made OpenMono.", "[Anomaly](https://anomaly.example) hat es gemacht.")).toHaveLength(2)
    expect(mismatches("x", "One.\n\n- **A.** a\n- **B.** b", "Eins.\n\n- **A.** a")).toHaveLength(2)
    expect(mismatches("x", "OpenMono fixes 92 of those choices.", "OpenMono legt 92 dieser Entscheidungen fest.")).toEqual([])
  })

  test("the English has no figure that is a fact", () => {
    // A number of the facts is a placeholder in the source, so each language writes it in its own format.
    const figures = Object.values(numbers("en")).map((value) => value.replace("°", ""))
    for (const [id, text] of Object.entries(source)) {
      // The screens write their numbers as their programs do, the same in every language.
      if (id.startsWith("screen.")) continue
      const prose = text.replace(/`[^`]+`/g, " ").replace(/\{\{\w+\}\}/g, " ")
      const typed = [...prose.matchAll(/\d[\d,.]*\d|\d/g)].map((match) => match[0]).filter((figure) => figure.length > 1 && figures.includes(figure))
      expect([id, typed]).toEqual([id, []])
    }
  })
})

describe("the screens", () => {
  const screenIds = Object.keys(source).filter((id) => id.startsWith("screen."))

  test("every string of a screen has a slot, but the descriptions for a screen reader", () => {
    const free = screenIds.filter((id) => !(id.slice(7) in slots))
    expect(free.every((id) => /\.(label|how)$/.test(id))).toBe(true)
    for (const name of Object.keys(slots)) expect([name, `screen.${name}` in source]).toEqual([name, true])
  })

  test("the English fits its slots and its rows", () => {
    for (const id of screenIds) expect(slotErrors(id, source[id as keyof typeof source])).toEqual([])
    expect(screenErrors("en", {})).toEqual([])
  })

  test("the four layouts: 112 and 88 columns, and the phone's content on 60 and 40, with cells of 8 to 12px", () => {
    expect(layouts).toEqual({ wide: { w: 112, small: false }, medium: { w: 88, small: false }, narrow: { w: 60, small: true }, compact: { w: 40, small: true } })
    const built = screensFor(translator("en")).openmono
    for (const name of layoutNames) for (const screen of built[name]) expect(screen.cols).toBe(layouts[name].w)
    // A layout shows from the pane where its cells are 8px: its columns and its margins, times 8 (app.css).
    const styles = readFileSync(path.join(import.meta.dir, "..", "src", "app.css"), "utf8")
    expect((layouts.wide.w + 4) * 8).toBe(928)
    expect((layouts.medium.w + 4) * 8).toBe(736)
    expect((layouts.narrow.w + 2) * 8).toBe(496)
    for (const width of [928, 736, 496]) expect(styles).toContain(`@container (width < ${width}px)`)
    // At most 12px a cell: 20px text.
    expect(styles).toContain("(var(--cols) + 2 * var(--pad-cells)), 1px), 12px);")
    // The Dashboard's boxes take the width: its bars end a cell from the box's side in every layout.
    for (const name of layoutNames) {
      const dashboard = built[name][2]!
      const bars = dashboard.lines.filter((line) => line.includes("core 1") || line.includes(" used "))
      expect(bars).toHaveLength(2)
      for (const line of dashboard.lines.filter((line) => line.includes("│"))) expect(width(line, "mono")).toBe(layouts[name].w)
    }
  })

  test("the wide Git log: the author and the time at the right, the longest time on the last cell", async () => {
    for (const locale of LOCALES) {
      const translation = locale === "en" ? {} : (await import(`../src/i18n/locales/${locale}.ts`)).default
      const built = screensFor(translator(locale, translation)).openmono
      for (const name of ["wide", "medium"] as const) {
        const git = built[name][3]!
        const rows = git.lines.slice(1, 11).map((line) => plain(line)).filter((line) => line.includes("David"))
        expect(rows).toHaveLength(8)
        // The longest time ends on the grid's last cell; the authors start in one cell, and so do the times.
        expect(Math.max(...rows.map((line) => width(line, "mono")))).toBe(layouts[name].w)
        const authors = new Set(rows.map((line) => width(line.slice(0, line.lastIndexOf("David")), "mono")))
        expect(authors.size).toBe(1)
        const author = [...authors][0]!
        // The command's subject width is the one drawn: from under the widest graph to the space before the author.
        expect(plain(git.lines[0]!)).toContain(`%<(${author - 13},trunc)%s %<(6)%an %ar`)
        // No subject is cut or runs into the author: a space parts them.
        for (const line of rows) expect(line.slice(0, line.lastIndexOf("David")).endsWith(" ")).toBe(true)
      }
    }
  })

  test("the wide Finance table: its columns spread so the trend arrow is in the cell of the chart's last session", () => {
    const built = screensFor(translator("en")).openmono
    for (const name of ["wide", "medium"] as const) {
      const lines = built[name][6]!.lines.map((line) => plain(line))
      const end = Math.max(...lines.filter((line) => line.includes("┤")).map((line) => width(line.trimEnd(), "mono")))
      expect(width(lines.find((line) => line.includes("└"))!, "mono")).toBe(end)
      const quotes = lines.filter((line) => /[↑↓]$/.test(line) && !line.includes("LAST "))
      expect(quotes).toHaveLength(5)
      for (const line of quotes) expect(width(line.slice(0, -1), "mono") + 1).toBe(end)
      // The table and the chart end on the grid's last cell, the arrow's second.
      expect(end + 1).toBe(layouts[name].w)
      // Every header ends where its column's figures do, and the gaps differ by one cell at most.
      const header = lines.find((line) => line.includes("SYM"))!
      for (const [label, value] of [["LAST", "182.40"], ["CHG%", "+1.76%"], ["VOL", "12.4M"], ["LOW", "178.65"]] as const)
        expect(header.indexOf(label) + label.length).toBe(quotes[0]!.indexOf(value) + value.length)
    }
    // At 88 columns the table is as it was.
    expect(plain(built.medium[6]!.lines.find((line) => line.includes("OPMN   "))!)).toBe(" OPMN   OpenMono Holdings     182.40    +3.15   +1.76%     12.4M    183.10    178.65  ↑")
  })

  test("a string wider than its slot, and a row it pushes off its column, are errors", () => {
    expect(slotErrors("screen.dashboard.quit", "verlassen")).toHaveLength(1)
    expect(slotErrors("screen.git.hint", "〔y Hinweis:〕")).toHaveLength(1)
    const errors = screenErrors("de", { "screen.opencode.ask": "x".repeat(90), "screen.logs.failed": "0 fehlgeschlagene Tests" })
    // 90 cells fit the 112 columns of the wide layout, and not the 88 of the medium one.
    expect(errors.some((error) => error.includes("screen OpenCode, medium layout"))).toBe(true)
    expect(errors.some((error) => error.includes("screen OpenCode, wide layout"))).toBe(false)
    expect(errors.some((error) => error.includes("screen Logs, compact layout"))).toBe(true)
    // A subject too long for its cells runs into the author's column, which starts on one cell in every row.
    const long = screenErrors("de", { "screen.git.subject.3": "x".repeat(60) })
    expect(long.some((error) => error.includes("screen Git, medium layout") && error.includes("the subject runs into the author's column"))).toBe(true)
    expect(long.some((error) => error.includes("screen Git, wide layout"))).toBe(false)
  })
})

describe("the translations", () => {
  for (const locale of TRANSLATED) {
    test(locale, async () => {
      const report = await checkLocale(locale)
      if (report.untranslated.length || report.stale.length)
        console.log(`${locale}: ${report.untranslated.length} of ${Object.keys(source).length} untranslated, ${report.stale.length} changed in English (bun run i18n ${locale})`)
      expect(report.errors).toEqual([])
    })
  }
})
