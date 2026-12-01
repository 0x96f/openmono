// @refresh reload
import { createHash } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { createHandler, StartServer } from "@solidjs/start/server"
import { getRequestEvent } from "solid-js/web"
import { register, translationElement, translationJson } from "~/i18n/registry"
import { translator } from "~/i18n"
import { translations } from "~/i18n/server"
import { families } from "~/lib/families"
import { fontUrl } from "~/lib/fonts"
import { fromPathname, LOCALES, route, tag, type Locale } from "~/lib/language"
import { markdownPath, ogImage, ogLocale, ogVideo, pageTitle, pageUrl, site } from "~/lib/site"
import { bootScript } from "~/lib/theme"
import { markdownKey } from "~/lib/view"

// Every language's translations, for the pages this server renders (the prerender, and the dev server). A page's
// own go into its document; the browser's scripts carry none (i18n/registry.ts).
register(translations)

// The languages whose page shows letters outside the `latin` files from its first screen: Cyrillic.
const nonLatin: Locale[] = ["ru", "uk"]

export default createHandler(() => (
  <StartServer
    document={({ assets, children, scripts }) => {
      const fonts = families.openmono.fonts
      // The page's language is its address: `/` is English, `/de` German.
      const event = getRequestEvent()
      const pathname = event ? new URL(event.request.url).pathname : "/"
      const locale = fromPathname(pathname)
      // A page of the site, or the page for an address it does not have (components/not-found.tsx), which is not
      // for search engines and has no Markdown and no other languages' addresses.
      const page = LOCALES.some((code) => route(code) === (pathname.replace(/\/+$/, "") || "/"))
      // The page's title and description (components/page.tsx), for link previews.
      const t = translator(locale, translations[locale])
      const title = pageTitle(t)
      const description = t("meta.description")
      // The build runs in site/, so the card is in public/og/ when it has been added (lib/site.ts). Its address
      // carries a hash of its bytes, so a platform that keeps a copy fetches it again when the card changes.
      const card = (file: string) => {
        const local = path.join(process.cwd(), "public", file)
        if (!existsSync(local)) return undefined
        return `${site.origin}${file}?v=${createHash("sha256").update(readFileSync(local)).digest("hex").slice(0, 8)}`
      }
      const imageAlt = t("meta.imageAlt", { title: t("meta.title") })
      const image = card(ogImage.path(locale))
      const video = card(ogVideo.path(locale))
      const website = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "OpenMono",
        url: pageUrl(locale),
        inLanguage: tag(locale),
        description,
        publisher: { "@type": "Organization", name: "Anomaly", url: "https://anoma.ly" },
      }
      return (
        // The family's accent and font variables (app.css) apply from the first paint. The site is one page, OpenMono's.
        <html lang={tag(locale)} data-family="openmono">
          <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
            <meta name="color-scheme" content="light dark" />
            <meta name="theme-color" content="#fbfbfb" media="(prefers-color-scheme: light)" />
            <meta name="theme-color" content="#0c0c0c" media="(prefers-color-scheme: dark)" />
            {/* The reader's theme, on <html> before the first paint: no flash of the other one (lib/theme.ts). */}
            <script innerHTML={bootScript(page ? markdownKey : undefined)} />
            {/* opencode.ai's favicons, with the same tags (packages/ui/src/components/favicon.tsx in its repo). */}
            <link rel="icon" type="image/png" href="/favicon-96x96-v3.png" sizes="96x96" />
            <link rel="shortcut icon" href="/favicon-v3.ico" />
            <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-v3.png" />
            <link rel="manifest" href="/site.webmanifest" />
            <meta name="apple-mobile-web-app-title" content="OpenMono" />
            {page ? (
              <>
                <link rel="canonical" href={pageUrl(locale)} />
                {/* The page in each language, and English for a reader whose language it does not have. */}
                {LOCALES.map((other) => (
                  <link rel="alternate" hreflang={tag(other)} href={pageUrl(other)} />
                ))}
                <link rel="alternate" hreflang="x-default" href={pageUrl("en")} />
                {/* For agents: this page as Markdown, which is in English, and the index of the site's Markdown
                    (script/agents.ts). */}
                <link rel="alternate" type="text/markdown" hreflang="en" href={markdownPath} />
                <link rel="describedby" href="/llms.txt" />
                {/* The link preview: Open Graph, and X's own tags. The large card once the language's image is there. */}
                <meta property="og:type" content="website" />
                <meta property="og:site_name" content="OpenMono" />
                <meta property="og:title" content={title} />
                <meta property="og:description" content={description} />
                <meta property="og:url" content={pageUrl(locale)} />
                <meta property="og:locale" content={ogLocale[locale]} />
                {LOCALES.filter((other) => other !== locale).map((other) => (
                  <meta property="og:locale:alternate" content={ogLocale[other]} />
                ))}
                {image && (
                  <>
                    <meta property="og:image" content={image} />
                    <meta property="og:image:type" content="image/png" />
                    <meta property="og:image:width" content={String(ogImage.width)} />
                    <meta property="og:image:height" content={String(ogImage.height)} />
                    <meta property="og:image:alt" content={imageAlt} />
                  </>
                )}
                {/* X plays video only from a hosted player page it has approved, so X shows the image. */}
                {video && (
                  <>
                    <meta property="og:video" content={video} />
                    <meta property="og:video:secure_url" content={video} />
                    <meta property="og:video:type" content="video/mp4" />
                    <meta property="og:video:width" content={String(ogVideo.width)} />
                    <meta property="og:video:height" content={String(ogVideo.height)} />
                  </>
                )}
                <meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
                <meta name="twitter:title" content={title} />
                <meta name="twitter:description" content={description} />
                {image && (
                  <>
                    <meta name="twitter:image" content={image} />
                    <meta name="twitter:image:alt" content={imageAlt} />
                  </>
                )}
                <script type="application/ld+json" innerHTML={JSON.stringify(website).replace(/</g, "\\u003c")} />
              </>
            ) : (
              <meta name="robots" content="noindex" />
            )}
            {/* The fonts' addresses carry a hash of their bytes (lib/fonts.ts). The preload's is the one in fonts.css,
                so the file is fetched once. */}
            <link
              rel="preload"
              href={fontUrl(`${fonts[0]}/${fonts[0]}-Regular-latin.woff2`)}
              as="font"
              type="font/woff2"
              crossorigin="anonymous"
            />
            {/* A Cyrillic page's first screen is in the Regular and Medium (the Download button) `cyrillic` files
                (script/fonts.py), a few kilobytes each: fetched with the `latin` one, it does not reflow when they
                arrive, and the page's load does not wait for a `rest` file. */}
            {nonLatin.includes(locale) &&
              ["Regular", "Medium"].map((style) => (
                <link
                  rel="preload"
                  href={fontUrl(`${fonts[0]}/${fonts[0]}-${style}-cyrillic.woff2`)}
                  as="font"
                  type="font/woff2"
                  crossorigin="anonymous"
                />
              ))}
            {fonts.map((font) => (
              <link rel="stylesheet" href={fontUrl(`${font}/fonts.css`)} />
            ))}
            {assets}
          </head>
          <body>
            <div id="app">{children}</div>
            {/* The page's own translations, which the browser reads to draw the same text (i18n/registry.ts). */}
            {locale !== "en" && <script type="application/json" id={translationElement} innerHTML={translationJson(locale)} />}
            {scripts}
          </body>
        </html>
      )
    }}
  />
))
