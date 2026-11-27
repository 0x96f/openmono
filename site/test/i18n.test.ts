// The translations (src/i18n/locales) against the English (src/i18n/source.ts). A translation that breaks a rule of
// src/i18n/check.ts fails; strings that are not translated yet, or whose English changed, are only listed.
import { describe, expect, test } from "bun:test"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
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
    expect(numbers("en").characters).toBe("3,526")
    expect(numbers("de").characters).toBe("3.526")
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

  test("a string wider than its slot, and a row it pushes off its column, are errors", () => {
    expect(slotErrors("screen.dashboard.quit", "verlassen")).toHaveLength(1)
    expect(slotErrors("screen.git.hint", "〔y Hinweis:〕")).toHaveLength(1)
    const errors = screenErrors("de", { "screen.opencode.ask": "x".repeat(90), "screen.logs.failed": "0 fehlgeschlagene Tests" })
    expect(errors.some((error) => error.includes("screen OpenCode, wide layout"))).toBe(true)
    expect(errors.some((error) => error.includes("screen Logs, compact layout"))).toBe(true)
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
