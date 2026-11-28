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
