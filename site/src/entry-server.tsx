// @refresh reload
import { createHandler, StartServer } from "@solidjs/start/server"
import { getRequestEvent } from "solid-js/web"
import { register, translationElement, translationJson } from "~/i18n/registry"
import { translations } from "~/i18n/server"
import { families } from "~/lib/families"
import { fontUrl } from "~/lib/fonts"
import { fromPathname, LOCALES, route, tag } from "~/lib/language"
import { markdownPath, pageUrl } from "~/lib/site"
import { bootScript } from "~/lib/theme"
import { markdownKey } from "~/lib/view"

// Every language's translations, for the pages this server renders (the prerender, and the dev server). A page's
// own go into its document; the browser's scripts carry none (i18n/registry.ts).
register(translations)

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
                {/* For agents: this page as Markdown, and the index of the site's Markdown (script/agents.ts). */}
                <link rel="alternate" type="text/markdown" href={markdownPath} />
                <link rel="describedby" href="/llms.txt" />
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
