import type { Translate } from "~/i18n"
import { route, type Locale } from "~/lib/language"

/**
 * The site's own address and the project's links: for the head (entry-server.tsx), the footer, and the Markdown
 * pages, llms.txt, robots.txt and sitemap.xml that script/agents.ts writes.
 */
export const site = {
  // In every absolute URL the site writes (no trailing slash). The dev deploy, dev.openmono.com, writes it too.
  origin: "https://openmono.com",
  repo: "https://github.com/anomalyco/openmono",
  release: "https://github.com/anomalyco/openmono/releases/latest",
  license: "https://github.com/anomalyco/openmono/blob/HEAD/OFL.txt",
}

/**
 * The page's absolute address in a language: the canonical URL, the `hreflang` alternates and the sitemap entry.
 * The site is one page, with an address for each language: English at the root, the others at `/<code>`.
 */
export const pageUrl = (locale: Locale = "en") => site.origin + route(locale)

/** The page's Markdown, from the root. */
export const markdownPath = "/index.md"

/** The page's title in a language: the family's name, then the language's "The open source mono font". */
export const pageTitle = (t: Translate) => `OpenMono · ${t("meta.title")}`

/** Each language's `og:locale`: Open Graph takes a language and a territory. */
export const ogLocale = {
  en: "en_US",
  de: "de_DE",
  es: "es_ES",
  fr: "fr_FR",
  it: "it_IT",
  da: "da_DK",
  pl: "pl_PL",
  ru: "ru_RU",
  uk: "uk_UA",
  no: "nb_NO",
  br: "pt_BR",
  tr: "tr_TR",
} satisfies Record<Locale, string>

/**
 * The link preview's card in a language: a 1200 × 630 PNG at `/og/<code>.png` (public/og/). The head names it only
 * when its file is there when the page is built (entry-server.tsx), so the image tags appear once the cards are added.
 */
export const ogImage = { path: (locale: Locale) => `/og/${locale}.png`, width: 1200, height: 630 }

/**
 * The card's three-second video, H.264 without sound, beside its image: `/og/<code>.mp4`, the same size. Named the
 * same way, only when its file is there when the page is built. The image stays, for the platforms that show no video.
 */
export const ogVideo = { path: (locale: Locale) => `/og/${locale}.mp4`, width: 1200, height: 630 }
