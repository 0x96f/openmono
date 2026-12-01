// The page and its Markdown (script/agents.ts) say the same thing: every number in the copy is checked against
// src/content/facts.ts, and the facts against the font files in ../fonts. The site is one page; the copy of the
// Nerd and Kinky pages that are removed for now stays in src/content, and its numbers are checked too.
import { describe, expect, test } from "bun:test"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { faq } from "~/content/faq"
import { alternates, characters, count, kinky, ligatureGrid, ligatureGroups, ligatures, logo, nerd, release, scripts, styles, weights, widths, zipMegabytes } from "~/content/facts"
import { install } from "~/content/install"
import { files, llms, page } from "~/content/markdown"
import { bundled, humans, iconSets, licenses, security } from "~/content/text-files"
import { english as englishText } from "~/content/numbers"
import { source } from "~/i18n/source"
import { pages } from "~/content/pages"
import { markdown, parse, plain } from "~/content/rich"
import { families, type Family } from "~/lib/families"
import { fontUrl } from "~/lib/fonts"
import { english, label, LOCALES } from "~/lib/language"
import { markdownPath, pageUrl, site } from "~/lib/site"

const root = path.join(import.meta.dir, "..")
const read = (file: string) => readFileSync(path.join(root, file), "utf8")
const all: Family[] = ["openmono", "nerd", "kinky"]

describe("facts", () => {
  test("the counts are the font files'", () => {
    const fonts = (family: string) => readdirSync(path.join(root, "..", "fonts", family, "ttf")).filter((file) => file.endsWith(".ttf"))
    expect(styles).toBe(90)
    expect(fonts("OpenMono")).toHaveLength(styles)
    expect(fonts("OpenMonoKinky")).toHaveLength(styles)
    expect(fonts("OpenMonoNerd").sort()).toEqual(nerd.styles.map((style) => `OpenMonoNerd-${style.replace(" ", "")}.ttf`).sort())
    expect(readdirSync(path.join(root, "..", "fonts", "OpenMonoNerd", "licenses"))).toHaveLength(nerd.sets.length)
  })

  test("the ligatures, the alternates and the letters", () => {
    expect(ligatures).toHaveLength(55)
    expect(new Set(ligatures).size).toBe(ligatures.length)
    expect(ligatureGrid).toHaveLength(ligatures.length)
    expect(alternates.map(([feature]) => feature)).toEqual(["cv01", "cv02", "cv03", "cv04"])
    expect(kinky.letters).toHaveLength(11)
    expect(kinky.shapes.flatMap(([letters]) => letters.split(" ")).sort()).toEqual([...kinky.letters].sort())
    expect(scripts).toHaveLength(6)
  })

  test("the hero's counts", () => {
    expect(pages.openmono.counts).toEqual([["styles", "90"], ["weights", "9"], ["widths", "5"], ["ligatures", "55"], ["alternates", "4"], ["characters", "3,527"]])
    expect(pages.nerd.counts).toEqual([["icons", "10,876"], ["icon sets", "16"], ["characters", "14,429"], ["styles", "4"], ["ligatures", "55"], ["cell each", "1"]])
    expect(pages.kinky.counts).toEqual([["letters with a kink", "11"], ["styles", "90"], ["weights", "9"], ["widths", "5"], ["ligatures", "55"], ["characters", "3,527"]])
  })
})

// Every "<number> <thing>" in the copy, with the number in figures or in words.
const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"]
const things: [RegExp, number[]][] = [
  [/styles/, [styles, nerd.styles.length]],
  [/weights/, [weights.length]],
  [/widths/, [widths.length]],
  [/(?:code )?ligatures/, [ligatures.length]],
  [/icons/, [nerd.icons]],
  [/(?:icon |Nerd Fonts )?sets/, [nerd.sets.length]],
  [/characters/, [characters.openmono, characters.nerd]],
  [/optional letters/, [alternates.length]],
  // The eleven of OpenMono Kinky, the four that are OpenMono's alternates, or the hundred of the Letters grid.
  [/letters/, [kinky.letters.length, alternates.length, 100]],
  [/alternates/, [alternates.length]],
  [/scripts/, [scripts.length]],
]

function wrong(text: string) {
  return things.flatMap(([thing, allowed]) =>
    [...text.matchAll(new RegExp(`\\b(\\d[\\d,]*|[A-Za-z]+) ${thing.source}\\b`, "g"))]
      .map((match) => ({ claim: match[0], value: /^\d/.test(match[1]!) ? Number(match[1]!.replace(/,/g, "")) : words.indexOf(match[1]!.toLowerCase()) }))
      .filter((item) => item.value >= 0 && !allowed.includes(item.value))
      .map((item) => item.claim),
  )
}

describe("the numbers in the copy", () => {
  test("the check finds a wrong number", () => {
    expect(wrong("91 styles, ten weights and 54 code ligatures in 3,528 characters")).toEqual(["91 styles", "ten weights", "54 code ligatures", "3,528 characters"])
    expect(wrong("90 styles, nine weights, Five widths, 55 ligatures, 10,876 icons from 16 Nerd Fonts sets, every character")).toEqual([])
  })

  test("the content", () => {
    for (const family of all) {
      const copy = [
        families[family].description,
        pages[family].lead,
        ...("about" in pages[family] ? pages.openmono.about : []),
        ...Object.values(pages[family].sections),
        ...faq[family].flat(),
        ...install[family].flatMap((platform) => platform.steps.map((step) => step.text)),
      ]
      expect(wrong(copy.map(plain).join("\n"))).toEqual([])
    }
  })

  test("the route", () => {
    expect(wrong(read("src/components/openmono.tsx"))).toEqual([])
  })

  test("the Markdown page and llms.txt", () => {
    for (const text of Object.values(files())) expect(wrong(text)).toEqual([])
  })
})

describe("the Markdown page", () => {
  const text = page()

  test("it has OpenMono's facts", () => {
    expect(text.startsWith(`# ${families.openmono.name}\n\n> ${families.openmono.description}\n`)).toBe(true)
    for (const [term, value] of pages.openmono.counts) expect(text).toContain(`- ${term.charAt(0).toUpperCase()}${term.slice(1)}: ${value}`)
    // The Letters grid is not in the Markdown: a reader that can't see has no use for it.
    for (const [id, sentence] of Object.entries(pages.openmono.sections)) if (id !== "letters") expect(text).toContain(sentence.split(". ")[0]!)
    for (const ligature of ligatures) expect(text).toContain(`\`${ligature}\``)
    expect(text).toContain(`The ${ligatures.length}, as typed:`)
    for (const [feature] of alternates) expect(text).toContain(`\`${feature}\``)
    for (const [name, value] of weights) expect(text).toContain(`| ${name} | \`${value}\` |`)
    for (const [name, stretch, cell] of widths) expect(text).toContain(`| ${name} | \`${stretch}\` | ${cell} |`)
    expect(text).toContain(`${styles} styles: ${weights.length} weights × ${widths.length} widths × upright and italic`)
    expect(text).toContain("11.8°")
    expect(text).toContain(`${count(characters.openmono)} characters`)
    for (const editor of ["VS Code", "Zed", "@font-face", "font-feature-settings"]) expect(text).toContain(editor)
    for (const name of ["OpenMono", "OpenMono Condensed", "OpenMono Nerd", "OpenMono Kinky"]) expect(text).toContain(`\`${name}\``)
    expect(text).toContain("OpenMonoAll-<version>.zip")
    expect(text).toContain(site.release)
    expect(text).toContain(`[SIL Open Font License 1.1](${site.license})`)
    expect(text).toContain("you cannot sell the fonts on their own")
    for (const credit of ["Iosevka", "Belleve Invis", "Nerd Fonts", "Anomaly", "Punch"]) expect(text).toContain(credit)
  })

  test("it has OpenMono Nerd: the counts, the icons, the styles and the terminals", () => {
    const section = text.slice(text.indexOf("\n## OpenMono Nerd\n"), text.indexOf("\n## OpenMono Kinky\n"))
    expect(section).toContain(pages.nerd.lead)
    for (const [term, value] of pages.nerd.counts) expect(section).toContain(`- ${term.charAt(0).toUpperCase()}${term.slice(1)}: ${value}`)
    for (const sentence of Object.values(pages.nerd.sections)) expect(section).toContain(sentence.split(". ")[0]!)
    expect(section).toContain(`${count(nerd.icons)} icons`)
    expect(section).toContain(`The ${nerd.sets.length} sets:`)
    expect(section).toContain(`${count(characters.nerd)} characters`)
    expect(section).toContain("Every character is one cell")
    for (const style of nerd.styles) expect(section).toContain(`| ${style} |`)
    // Every terminal's setting is under Install, with the Nerd page's own steps.
    for (const step of install.nerd.find((platform) => platform.name === "Terminal")!.steps) {
      expect(text).toContain(markdown(step.text))
      if (step.code) for (const line of step.code.replace(/<[^>]+>/g, "").split("\n")) expect(text).toContain(line)
    }
    for (const terminal of ["Ghostty", "WezTerm", "kitty", "Alacritty", "iTerm2", "VS Code"]) expect(text).toContain(terminal)
  })

  test("it has OpenMono Kinky: the counts and the eleven letters", () => {
    const section = text.slice(text.indexOf("\n## OpenMono Kinky\n"), text.indexOf("\n## Download\n"))
    expect(section).toContain(pages.kinky.lead)
    for (const [term, value] of pages.kinky.counts) expect(section).toContain(`- ${term.charAt(0).toUpperCase()}${term.slice(1)}: ${value}`)
    for (const letter of kinky.letters) expect(section).toContain(`\`${letter}\``)
    for (const [, shape] of kinky.shapes) expect(section).toContain(shape)
    expect(section).toContain(`${styles} styles`)
    expect(section).toContain(`${count(characters.openmono)} characters`)
  })

  test("every install step and every question of the page", () => {
    for (const platform of install.openmono) {
      expect(text).toContain(`### ${platform.name}\n`)
      for (const step of platform.steps) {
        expect(text).toContain(markdown(step.text))
        if (step.code) for (const line of step.code.replace(/<[^>]+>/g, "").split("\n")) expect(text).toContain(line)
      }
    }
    for (const [question, answer] of faq.openmono) {
      expect(text).toContain(`### ${question}\n`)
      for (const block of parse(answer)) {
        const first = block.type === "paragraph" ? block.inline[0] : block.items[0]?.[0]
        if (typeof first === "string") expect(text).toContain(first)
      }
    }
  })
})

describe("the fonts on the web", () => {
  const versions: Record<string, string> = JSON.parse(read("src/lib/font-versions.json"))

  test("every font address the site writes by hand carries the hash script/fonts.py wrote", () => {
    const urls = [...read("src/app.css").matchAll(/url\("\/fonts\/([^"?]+)(?:\?v=([^"]*))?"\)/g)]
    expect(urls.map((match) => match[1])).toEqual(["OpenMonoNerd/OpenMonoNerd-Regular-icons.woff2", "OpenMonoKinky/OpenMonoKinky-Regular-latin.woff2"])
    for (const [, file, version] of urls) {
      expect(version).toMatch(/^[0-9a-f]{8}$/)
      expect(version).toBe(versions[file!]!)
    }
    // The document's preload and stylesheet links take theirs from the same file.
    expect(fontUrl("OpenMono/fonts.css")).toBe(`/fonts/OpenMono/fonts.css?v=${versions["OpenMono/fonts.css"]}`)
    expect(fontUrl("OpenMono/OpenMono-Regular-latin.woff2")).toMatch(/^\/fonts\/OpenMono\/OpenMono-Regular-latin\.woff2\?v=[0-9a-f]{8}$/)
    const document = read("src/entry-server.tsx")
    expect(document).toContain("href={fontUrl(`${fonts[0]}/${fonts[0]}-Regular-latin.woff2`)}")
    expect(document).toContain("href={fontUrl(`${font}/fonts.css`)}")
    expect(document).not.toMatch(/href=\{`\/fonts\//)
  })

  test("the cut files, where they are cut, have the hashes of their addresses", () => {
    const folder = path.join(root, "public", "fonts")
    if (!existsSync(path.join(folder, "OpenMono", "fonts.css"))) return
    // Files cut by an older script/fonts.py are checked once `bun run fonts` cuts them again.
    if (statSync(path.join(folder, "OpenMono", "fonts.css")).mtimeMs < statSync(path.join(root, "script", "fonts.py")).mtimeMs) return
    const hash = (file: string) => new Bun.CryptoHasher("sha256").update(readFileSync(path.join(folder, file))).digest("hex").slice(0, 8)
    for (const [file, version] of Object.entries(versions)) expect(`${file} ${hash(file)}`).toBe(`${file} ${version}`)
    // Each style's latin file has the logo, in its unicode-range and under its hash.
    const css = readFileSync(path.join(folder, "OpenMono", "fonts.css"), "utf8")
    const rules = css.split("\n").filter((line) => line.startsWith("@font-face"))
    // Three for each style: `latin`, `cyrillic` for the Russian and Ukrainian pages, and `rest`.
    expect(rules).toHaveLength(styles * 3)
    for (const rule of rules) {
      expect(rule).toMatch(/src:url\('OpenMono-\w+-(latin|rest|cyrillic)\.woff2\?v=[0-9a-f]{8}'\)/)
      expect(rule.includes("U+10C0DE")).toBe(rule.includes("-latin.woff2"))
    }
  })

  test("the OpenCode logo is a character of the fonts, in each style's latin file and not among Nerd's icons", () => {
    expect(logo.codePointAt(0)).toBe(0x10c0de)
    const script = read("script/fonts.py")
    expect(script).toContain("LOGO = 0x10C0DE")
    expect(script).toContain("    (LOGO, LOGO),\n]")
    expect(script).toContain("ICONS = [(0xE000, 0xF8FF), (0xF0000, LOGO - 1), (LOGO + 1, 0x10FFFF)]")
    // The Characters grid sets it in the font: no drawing of it there.
    const grid = read("src/components/openmono.tsx")
    expect(grid).toContain('<span role="img" aria-label={t("characters.logo")} title={codePoint(logo)}>')
    expect(grid).not.toContain("<svg viewBox=\"0 0 240 300\"")
    expect(page()).toContain("`U+10C0DE` draws the OpenCode logo")
  })
})

describe("the FAQ", () => {
  test("\"What is OpenMono?\" comes after who made it and before the other two families", () => {
    const asked = faq.openmono.map(([question]) => question)
    expect(asked.slice(asked.indexOf("Who made OpenMono?"), asked.indexOf("What is OpenMono Kinky?") + 1)).toEqual([
      "Who made OpenMono?",
      "What is OpenMono?",
      "What is OpenMono Nerd?",
      "What is OpenMono Kinky?",
    ])
    const answer = markdown(faq.openmono[asked.indexOf("What is OpenMono?")]![1])
    expect(answer).toBe(
      `The open source mono font: ${styles} styles in nine weights and five widths, upright and italic, with ${ligatures.length} code ligatures that keep their cells. It is free for anyone. Anomaly made it for OpenCode.`,
    )
    // The Markdown has it in the same place.
    expect(page()).toContain(`### What is OpenMono?\n\n${answer}\n\n### What is OpenMono Nerd?\n`)
  })
})

describe("the pages that are removed for now", () => {
  const paths = /["'`(]\/(nerd|kinky)\b/

  test("no copy and no code links to them", () => {
    for (const family of all) {
      const copy = [...faq[family].flat(), ...install[family].flatMap((platform) => platform.steps.map((step) => step.text)), ...Object.values(pages[family].sections)]
      for (const item of copy) expect(item).not.toMatch(/\]\(\//)
    }
    for (const file of ["src/routes/index.tsx", "src/components/footer.tsx", "src/components/top.tsx", "src/entry-server.tsx", "src/lib/families.ts", "src/lib/site.ts"])
      expect(read(file)).not.toMatch(paths)
    expect(readdirSync(path.join(root, "src", "routes")).sort()).toEqual(["[...404].tsx", "[locale].tsx", "index.tsx"])
  })

  test("the files for agents list one page", () => {
    const written = files()
    expect(Object.keys(written).sort()).toEqual([".well-known/security.txt", "humans.txt", "index.md", "licenses.txt", "llms-full.txt", "llms.txt", "robots.txt", "sitemap.xml"])
    // licenses.txt names the Nerd Fonts license file, licenses/nerd-fonts.txt, which is not a page.
    for (const text of Object.values(written)) expect(text).not.toMatch(/(?<!licenses)\/(nerd|kinky)(\.md)?\b/)
  })
})

describe("llms.txt and the other files", () => {
  test("the llms.txt format", () => {
    const text = llms()
    expect(text.match(/^# /gm)).toHaveLength(1)
    expect(text.startsWith("# OpenMono\n\n> ")).toBe(true)
    const sections = text.split(/^## /m).slice(1)
    expect(sections.map((section) => section.split("\n")[0])).toEqual(["Pages", "Languages", "Optional"])
    // Every language of the page, with its address.
    for (const locale of LOCALES) expect(text).toContain(`- [${label(locale)}](${pageUrl(locale)}): The page in ${english(locale)}.`)
    for (const section of sections)
      for (const line of section.split("\n").slice(1).filter(Boolean)) expect(line).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)]+\): \S/)
    expect(sections[0]!.split("\n").slice(1).filter(Boolean)).toHaveLength(1)
    expect(text).toContain(`- [OpenMono](${site.origin}${markdownPath}): `)
    for (const url of [site.repo, site.release, site.license]) expect(text).toContain(`](${url}): `)
  })

  test("llms-full.txt is the page", () => {
    const written = files()
    expect(written[markdownPath.slice(1)]).toBe(`${page()}\n`)
    expect(written["llms-full.txt"]).toBe(`${page()}\n`)
  })

  test("robots.txt and the sitemap", () => {
    const written = files()
    expect(written["robots.txt"]).toContain(`Sitemap: ${site.origin}/sitemap.xml`)
    expect([...written["sitemap.xml"]!.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])).toEqual(LOCALES.map((locale) => pageUrl(locale)))
  })

  test("humans.txt: the wordmark, the families and the credits the README gives", () => {
    const text = humans()
    expect(files()["humans.txt"]).toBe(text)
    const lines = text.split("\n").filter(Boolean)
    // One measure: every line starts on the margin and none is wider than the wordmark.
    const measure = [...lines[0]!].length
    expect(measure).toBe(44)
    for (const line of lines) {
      expect(line.startsWith("    ")).toBe(true)
      expect([...line].length).toBeLessThanOrEqual(measure)
    }
    // Rows with a leader fill the measure.
    for (const line of lines.filter((item) => item.includes(" .."))) expect([...line].length).toBe(measure)
    expect(text).toContain("THE OPEN SOURCE MONO FONT")
    expect(text).toContain("A TYPEFACE BY ANOMALY")
    expect(text).toContain(` ${styles} styles\n`)
    expect(text).toContain(` ${nerd.styles.length} styles, ${count(nerd.icons)} icons\n`)
    expect(text).toContain(` ${styles} styles, ${kinky.letters.length} letters\n`)
    for (const credit of ["Anomaly", "Iosevka, Belleve Invis", "Nerd Fonts", "Punch", "SIL OFL 1.1"]) expect(text).toContain(credit)
    // The README gives the same credits, and the file names nobody else: no handles and no addresses of people.
    for (const credit of ["Belleve Invis", "Nerd Fonts", "Punch"]) expect(read("../README.md")).toContain(credit)
    expect(text).not.toMatch(/@|x\.com/)
    expect(text).toContain(site.repo.replace("https://", ""))
    // Every character is one the font has: the block elements, the box-drawing line and ASCII.
    expect(text).toMatch(/^[\n -~█▀▄─]+$/)
    // llms.txt lists it, as opencode.ai's does.
    expect(llms()).toContain(`- [humans.txt](${site.origin}/humans.txt): `)
  })

  test("security.txt has RFC 9116's fields, its policy, and expires six months after the release", () => {
    const text = security()
    const fields = text.split("\n").filter((line) => line && !line.startsWith("#")).map((line) => [line.slice(0, line.indexOf(": ")), line.slice(line.indexOf(": ") + 2)])
    expect(fields).toEqual([
      ["Contact", `${site.repo}/security/advisories/new`],
      ["Contact", "mailto:security@anoma.ly"],
      ["Expires", "2027-05-28T00:00:00.000Z"],
      ["Preferred-Languages", "en"],
      ["Policy", `${site.repo}/blob/HEAD/SECURITY.md`],
      ["Canonical", `${site.origin}/.well-known/security.txt`],
    ])
    // The same on every build of a release: from its day, not the day of the build.
    expect(security()).toBe(text)
    expect(security(new Date("2027-01-15T00:00:00Z"))).toContain("Expires: 2027-07-15T00:00:00.000Z")
    // The policy it names is in the repository.
    expect(read("../SECURITY.md")).toContain(`${site.repo}/security/advisories/new`)
    // RFC 9116: Expires is less than a year away (2.5.5), and every other line is a comment or blank.
    expect(new Date("2027-05-28T00:00:00.000Z").getTime() - new Date(`${release.date}T00:00:00Z`).getTime()).toBeLessThan(366 * 24 * 60 * 60 * 1000)
    for (const line of text.split("\n")) expect(line === "" || line.startsWith("#") || /^[A-Za-z-]+: \S/.test(line)).toBe(true)
    for (const line of text.split("\n")) expect([...line].length).toBeLessThanOrEqual(80)
    expect(text).toContain("| Expires            | 28 May 2027 ")
    // The file is written where the RFC puts it, and served as plain text.
    expect(Object.keys(files())).toContain(".well-known/security.txt")
    for (const file of ["/humans.txt", "/licenses.txt", "/.well-known/security.txt"]) expect(read("public/_headers")).toContain(`${file}\n  ! Content-Type\n  Content-Type: text/plain; charset=utf-8`)
  })

  test("humans.txt is dated by the release", () => {
    expect(humans()).toContain("last updated 28 November 2026")
  })

  test("licenses.txt: every library in the scripts, its version and its license text", () => {
    const text = licenses()
    expect(files()["licenses.txt"]).toBe(text)
    for (const name of ["solid-js", "@solidjs/router", "@solidjs/meta", "@solidjs/start", "seroval", "vite"]) {
      const version = JSON.parse(read(`node_modules/${name}/package.json`)).version
      expect(text).toContain(`- ${name} ${version} (MIT)`)
    }
    // Each one's copyright notice and the permission notice, and none of the licenses Vite bundles into its command.
    expect(text).toContain("Copyright (c) 2016-2025 Ryan Carniato")
    expect(text).toContain("VoidZero Inc. and Vite contributors")
    expect(text.match(/Permission is hereby granted/g)).toHaveLength(bundled.length)
    expect(text).not.toContain("Licenses of bundled dependencies")
  })

  test("licenses.txt: every icon the page draws is in a set it names, with the set's license file", () => {
    const text = licenses()
    // The icons script/fonts.py puts in OpenMono Nerd's `icons` file: the private-use characters of the pages.
    const pages = [...new Bun.Glob("src/**/*.tsx").scanSync(root)].map((file) => read(file)).join("")
      .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    const icons = [...new Set([...pages].map((char) => char.codePointAt(0)!))].filter((code) => (code >= 0xe000 && code <= 0xf8ff) || (code >= 0xf0000 && code !== 0x10c0de))
    expect(icons.length).toBeGreaterThan(50)
    for (const code of icons) expect([code.toString(16), iconSets.some((set) => set.ranges.some(([a, b]) => code >= a && code <= b))]).toEqual([code.toString(16), true])
    for (const set of iconSets) {
      expect(text).toContain(`- ${set.name} (${set.license}): `)
      for (const file of set.file.split(", ")) expect(existsSync(path.join(root, "..", "fonts", "OpenMonoNerd", "licenses", file))).toBe(true)
      expect(read("../fonts/OpenMonoNerd/NERD-FONTS.md")).toContain(`| ${set.name.replace(" and the Nerd Fonts icons", "")} |`)
    }
    expect(text).toContain(`${site.repo}/blob/HEAD/fonts/OpenMonoNerd/NERD-FONTS.md`)
    expect(text).toContain(`${site.repo}/tree/HEAD/fonts/OpenMonoNerd/licenses`)
  })

  test("the release: the zip's size is set, in the Markdown and beside the Download button", () => {
    expect(release.version).toMatch(/^\d+\.\d{3}$/)
    expect(release.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(release.zipBytes).toBeGreaterThan(10_000_000)
    expect(zipMegabytes).toBe(113)
    expect(page()).toContain("`OpenMonoAll-<version>.zip` (ZIP, 113 MB)")
    expect(englishText(source["top.size"])).toBe("ZIP, 113 MB")
  })

  test("the origin is one constant, and the links are the footer's and the Download button's", () => {
    expect(site.origin).toMatch(/^https:\/\/[^/]+$/)
    expect(pageUrl()).toBe(`${site.origin}/`)
    expect(pageUrl("de")).toBe(`${site.origin}/de`)
    expect(read("src/components/footer.tsx")).toContain(`"${site.license}"`)
    expect(read("src/components/footer.tsx")).toContain(`"${site.repo}"`)
    expect(read("src/lib/download.ts")).toContain("site.release")
    expect(read("src/entry-server.tsx")).toContain("href={markdownPath}")
    expect(read("src/entry-server.tsx")).toContain("href={pageUrl(locale)}")
  })
})
