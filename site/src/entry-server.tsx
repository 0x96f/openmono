// @refresh reload
import { createHandler, StartServer } from "@solidjs/start/server"
import { families } from "~/lib/families"
import { markdownPath, pageUrl } from "~/lib/site"

export default createHandler(() => (
  <StartServer
    document={({ assets, children, scripts }) => {
      const fonts = families.openmono.fonts
      return (
        // The family's accent and font variables (app.css) apply from the first paint. The site is one page, OpenMono's.
        <html lang="en" data-family="openmono">
          <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
            <meta name="color-scheme" content="light dark" />
            <meta name="theme-color" content="#fbfbfb" media="(prefers-color-scheme: light)" />
            <meta name="theme-color" content="#0c0c0c" media="(prefers-color-scheme: dark)" />
            {/* opencode.ai's favicons, with the same tags (packages/ui/src/components/favicon.tsx in its repo). */}
            <link rel="icon" type="image/png" href="/favicon-96x96-v3.png" sizes="96x96" />
            <link rel="shortcut icon" href="/favicon-v3.ico" />
            <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-v3.png" />
            <link rel="manifest" href="/site.webmanifest" />
            <meta name="apple-mobile-web-app-title" content="OpenMono" />
            <link rel="canonical" href={pageUrl} />
            {/* For agents: this page as Markdown, and the index of the site's Markdown (script/agents.ts). */}
            <link rel="alternate" type="text/markdown" href={markdownPath} />
            <link rel="describedby" href="/llms.txt" />
            <link
              rel="preload"
              href={`/fonts/${fonts[0]}/${fonts[0]}-Regular-latin.woff2`}
              as="font"
              type="font/woff2"
              crossorigin="anonymous"
            />
            {fonts.map((font) => (
              <link rel="stylesheet" href={`/fonts/${font}/fonts.css`} />
            ))}
            {assets}
          </head>
          <body>
            <div id="app">{children}</div>
            {scripts}
          </body>
        </html>
      )
    }}
  />
))
