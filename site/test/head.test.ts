// The head of each page: its title and description, its address and the other languages', the link preview (Open
// Graph and X's tags), the WebSite data, and the font preloads. Against the source, and against the built files where
// the site is built (.output/public).
import { describe, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { files } from "~/content/markdown"
import { translator } from "~/i18n"
import { LOCALES, missing, tag, type Locale } from "~/lib/language"
import { fontUrl } from "~/lib/fonts"
import { ogImage, ogLocale, ogVideo, pageTitle, pageUrl, site } from "~/lib/site"

const root = path.join(import.meta.dir, "..")
const read = (file: string) => readFileSync(path.join(root, file), "utf8")
const built = path.join(root, ".output", "public")
// A build of this source: its Markdown is the one the source writes now. An older build in .output is not checked.
const fresh = () => existsSync(path.join(built, "index.md")) && readFileSync(path.join(built, "index.md"), "utf8") === files()["index.md"]
const translation = async (locale: Locale) => (locale === "en" ? {} : (await import(`../src/i18n/locales/${locale}.ts`)).default)

describe("the head, in the source", () => {
  test("the title and the description are the page's, in each language", async () => {
    expect(pageTitle(translator("en"))).toBe("OpenMono · The open source mono font")
    expect(read("src/components/page.tsx")).toContain("<Title>{pageTitle(t)}</Title>")
    expect(read("src/components/page.tsx")).toContain('<Meta name="description" content={t("meta.description")} />')
    for (const locale of LOCALES) {
      const t = translator(locale, await translation(locale))
      // Translated, and short enough for a search result.
      if (locale !== "en") expect([locale, t("meta.title")]).not.toEqual([locale, translator("en")("meta.title")])
      expect([locale, pageTitle(t).length <= 60]).toEqual([locale, true])
      expect([locale, t("meta.description").length <= 165]).toEqual([locale, true])
    }
    const english = translator("en")("meta.description").length
    expect(english).toBeGreaterThanOrEqual(140)
    expect(english).toBeLessThanOrEqual(155)
  })

  test("the link preview and the WebSite data are on the pages only", () => {
    const head = read("src/entry-server.tsx")
    for (const part of [
      '<meta property="og:type" content="website" />',
      '<meta property="og:site_name" content="OpenMono" />',
      '<meta property="og:title" content={title} />',
      '<meta property="og:description" content={description} />',
      '<meta property="og:url" content={pageUrl(locale)} />',
      '<meta property="og:locale" content={ogLocale[locale]} />',
      '<meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />',
      '<script type="application/ld+json"',
      '<link rel="alternate" type="text/markdown" hreflang="en" href={markdownPath} />',
    ])
      expect(head).toContain(part)
    // All of them are in the branch of a page of the site; the 404 has noindex instead.
    const [pages, notFound] = head.split('<meta name="robots" content="noindex" />')
    expect(pages).toContain("og:title")
    expect(notFound).not.toContain("og:")
    expect(notFound).not.toContain("twitter:")
    expect(Object.keys(ogLocale)).toEqual([...LOCALES])
    expect(ogImage.path("de")).toBe("/og/de.png")
    expect(ogVideo.path("de")).toBe("/og/de.mp4")
    for (const part of ['<meta property="og:video" content={video} />', '<meta property="og:video:secure_url" content={video} />', '<meta property="og:video:type" content="video/mp4" />'])
      expect(head).toContain(part)
    expect(head).not.toContain("twitter:player")
    // Served as video, and kept a day: the cards' names carry no hash.
    const headers = read("public/_headers")
    expect(headers).toContain("/og/*\n  ! Cache-Control\n  Cache-Control: public, max-age=86400\n")
    expect(headers).toContain("/og/*.mp4\n  ! Content-Type\n  Content-Type: video/mp4\n")
    expect(headers).not.toMatch(/\/og\/\*[^/]*immutable/)
    // HTTPS only, for this host alone: dev.openmono.com is a zone of its own.
    expect(headers).toContain("/*\n  Strict-Transport-Security: max-age=31536000\n")
    expect(headers).not.toContain("includeSubDomains")
    // The description names the other two families in full, in every language (src/i18n/check.ts keeps the names).
    expect(translator("en")("meta.description")).toContain("plus OpenMono Nerd for terminals and OpenMono Kinky.")
  })

  test("the Markdown shortcut works only while no control has focus", () => {
    const view = read("src/lib/view.ts")
    expect(view).toContain('if (focused && focused !== document.body && focused !== document.documentElement && focused.localName !== "main") return')
  })
})

describe("the Cyrillic files", () => {
  test("script/fonts.py cuts one from each style of OpenMono, and `rest` leaves Cyrillic to it", () => {
    expect(read("script/fonts.py")).toContain("CYRILLIC = [(0x0400, 0x045F), (0x0490, 0x0491), (0x2116, 0x2116)]")
    const file = path.join(root, "public", "fonts", "OpenMono", "fonts.css")
    if (!existsSync(file) || !readFileSync(file, "utf8").includes("-cyrillic.")) return
    const rules = readFileSync(file, "utf8").split("\n").filter((line) => line.startsWith("@font-face"))
    const cyrillic = rules.filter((rule) => rule.includes("-cyrillic.woff2"))
    expect(cyrillic).toHaveLength(rules.length / 3)
    for (const rule of cyrillic) expect(rule).toContain("unicode-range:U+0400-045F,U+0490-0491,U+2116}")
    // No overlap: a text in Cyrillic, rendered or loaded with document.fonts.load(), needs only the small file.
    const covers = (rule: string, code: number) =>
      rule.slice(rule.indexOf("unicode-range:") + 14, -1).split(",").some((range) => {
        const [a, b = a] = range.slice(2).split("-").map((hex) => Number.parseInt(hex, 16))
        return code >= a! && code <= b!
      })
    for (const rule of rules.filter((rule) => rule.includes("-rest.woff2"))) for (const code of [0x400, 0x430, 0x45f, 0x491, 0x2116]) expect(covers(rule, code)).toBe(false)
    for (const style of ["Regular", "Medium"]) {
      expect(fontUrl(`OpenMono/OpenMono-${style}-cyrillic.woff2`)).toMatch(/\?v=[0-9a-f]{8}$/)
      expect(rules.find((rule) => rule.includes(`OpenMono-${style}-cyrillic.woff2`))).toContain(fontUrl(`OpenMono/OpenMono-${style}-cyrillic.woff2`).split("/").at(-1)!)
    }
  })
})

describe("the head, in the built files", () => {
  const meta = (html: string, key: string) =>
    [...html.matchAll(new RegExp(`<meta (?:data-sm="[^"]*" )?(?:property|name)="${key.replace(/[.:]/g, "\\$&")}" content="([^"]*)"[^>]*>`, "g"))].map((match) => decode(match[1]!))

  test("each language's page", async () => {
    if (!fresh()) return
    for (const locale of LOCALES) {
      const html = readFileSync(path.join(built, locale === "en" ? "index.html" : `${locale}.html`), "utf8")
      const head = html.slice(0, html.indexOf("</head>"))
      const t = translator(locale, await translation(locale))
      const title = pageTitle(t)
      const description = t("meta.description")
      expect(decode(head.match(/<title[^>]*>([^<]*)<\/title>/)![1]!)).toBe(title)
      expect(meta(head, "description")).toEqual([description])
      expect(head).toContain(`<link rel="canonical" href="${pageUrl(locale)}">`)
      for (const other of LOCALES) expect(head).toContain(`<link rel="alternate" hreflang="${tag(other)}" href="${pageUrl(other)}">`)
      expect(head).toContain(`<link rel="alternate" hreflang="x-default" href="${pageUrl("en")}">`)
      expect(head).toContain('<link rel="alternate" type="text/markdown" hreflang="en" href="/index.md">')
      expect(head).not.toContain('name="robots"')
      // Open Graph and X's tags: the page's own title, description and address.
      expect(meta(head, "og:type")).toEqual(["website"])
      expect(meta(head, "og:site_name")).toEqual(["OpenMono"])
      expect(meta(head, "og:title")).toEqual([title])
      expect(meta(head, "og:description")).toEqual([description])
      expect(meta(head, "og:url")).toEqual([pageUrl(locale)])
      expect(meta(head, "og:locale")).toEqual([ogLocale[locale]])
      expect(meta(head, "og:locale:alternate").sort()).toEqual(LOCALES.filter((other) => other !== locale).map((other) => ogLocale[other]).sort())
      expect(meta(head, "twitter:title")).toEqual([title])
      expect(meta(head, "twitter:description")).toEqual([description])
      // The card's tags only once its file is there.
      // Each address carries a hash of the file's bytes, so a platform fetches a changed card again.
      const card = existsSync(path.join(root, "public", ogImage.path(locale)))
      expect(meta(head, "twitter:card")).toEqual([card ? "summary_large_image" : "summary"])
      expect(meta(head, "og:image")).toEqual(card ? [hashed(ogImage.path(locale))] : [])
      expect(meta(head, "twitter:image")).toEqual(card ? [hashed(ogImage.path(locale))] : [])
      if (card) expect(meta(head, "og:image:width")).toEqual([String(ogImage.width)])
      // The alternative text says what the card shows: the name over its lines, and the title's words under it.
      const alt = t("meta.imageAlt", { title: t("meta.title") })
      expect(alt).toContain(t("meta.title"))
      if (locale !== "en") expect(t("meta.imageAlt")).not.toBe(translator("en")("meta.imageAlt"))
      expect(meta(head, "og:image:alt")).toEqual(card ? [alt] : [])
      expect(meta(head, "twitter:image:alt")).toEqual(card ? [alt] : [])
      // The video beside the image, once its file is there; the card stays an image card, and X has no player.
      const clip = existsSync(path.join(root, "public", ogVideo.path(locale)))
      const video = clip ? [hashed(ogVideo.path(locale))] : []
      expect(meta(head, "og:video")).toEqual(video)
      expect(meta(head, "og:video:secure_url")).toEqual(video)
      expect(meta(head, "og:video:type")).toEqual(clip ? ["video/mp4"] : [])
      expect(meta(head, "og:video:width")).toEqual(clip ? [String(ogVideo.width)] : [])
      expect(meta(head, "og:video:height")).toEqual(clip ? [String(ogVideo.height)] : [])
      expect(head).not.toContain("twitter:player")
      // The WebSite data.
      const data = JSON.parse(head.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)![1]!)
      expect(data).toMatchObject({ "@type": "WebSite", name: "OpenMono", url: pageUrl(locale), inLanguage: tag(locale), publisher: { "@type": "Organization", name: "Anomaly", url: "https://anoma.ly" } })
      // The Regular `latin` file, and on a Cyrillic page the small Regular and Medium `cyrillic` files too.
      const preloads = [...head.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)].map((match) => match[1])
      const cyrillic = ["Regular", "Medium"].map((style) => fontUrl(`OpenMono/OpenMono-${style}-cyrillic.woff2`))
      expect(preloads).toEqual(["ru", "uk"].includes(locale) ? [fontUrl("OpenMono/OpenMono-Regular-latin.woff2"), ...cyrillic] : [fontUrl("OpenMono/OpenMono-Regular-latin.woff2")])
      for (const preload of preloads) expect(preload).toMatch(/\?v=[0-9a-f]{8}$/)
    }
  })

  test("the 404s: noindex, and no link preview", () => {
    if (!fresh()) return
    for (const locale of LOCALES) {
      const html = readFileSync(path.join(built, `${missing(locale).slice(1)}.html`), "utf8")
      const head = html.slice(0, html.indexOf("</head>"))
      expect(head).toContain('<meta name="robots" content="noindex">')
      expect(head).not.toContain("og:")
      expect(head).not.toContain("twitter:")
      expect(head).not.toContain('rel="canonical"')
      expect(head).not.toContain("application/ld+json")
    }
  })

  test("no build manifest is served", () => {
    const assets = path.join(root, "..", "specimen", ".cloudflare", "output", "v0", "workers", "default", "assets")
    if (!existsSync(path.join(assets, "index.html"))) return
    expect(existsSync(path.join(assets, ".vite"))).toBe(false)
  })
})

/** A card's address as the head writes it: absolute, with a hash of the file. */
function hashed(file: string) {
  return `${site.origin}${file}?v=${createHash("sha256").update(readFileSync(path.join(root, "public", file))).digest("hex").slice(0, 8)}`
}

function decode(text: string) {
  return text.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
}
