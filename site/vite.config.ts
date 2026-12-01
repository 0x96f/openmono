import { spawn } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { defineConfig, type PluginOption } from "vite"
import { solidStart } from "@solidjs/start/config"
import { nitro } from "nitro/vite"
import { LOCALES, missing, route } from "./src/lib/language"

/**
 * The Markdown pages, llms.txt and robots.txt that script/agents.ts writes into public/, in dev: written again when
 * their content changes, and served as UTF-8 text. One that is missing is a 404, not the app's HTML.
 */
const agents = (): PluginOption => ({
  name: "openmono-agents",
  apply: "serve",
  configureServer(server) {
    server.watcher.on("change", (file) => {
      if (/\/src\/(content|lib)\//.test(file)) spawn("bun", ["script/agents.ts"], { cwd: server.config.root, stdio: "inherit" })
    })
    server.middlewares.use((request, response, next) => {
      const pathname = (request.url ?? "").split("?")[0] ?? ""
      const type = /^\/[\w-]+\.md$/.test(pathname)
        ? "text/markdown"
        : /^\/(\.well-known\/)?[\w-]+\.txt$/.test(pathname)
          ? "text/plain"
          : undefined
      if (!type) return next()
      const file = path.join(server.config.publicDir, pathname)
      response.setHeader("Content-Type", `${existsSync(file) ? type : "text/plain"}; charset=utf-8`)
      if (existsSync(file)) return response.end(readFileSync(file))
      response.statusCode = 404
      response.end("Not found\n")
    })
  },
})

export default defineConfig({
  plugins: [
    agents(),
    solidStart() as PluginOption,
    nitro({
      compatibilityDate: "2024-09-19",
      // Static files only: the page is prerendered, so the content shows without JavaScript and the interactive
      // parts hydrate. The deploy serves .output/public as a Worker's assets (../vite.config.ts).
      preset: "static",
      // One page for each language: `/` in English, `/de` and the others each in their own (src/lib/language.ts).
      // A language's page is written as `de.html`, not `de/index.html`, so it is served at `/de`, its canonical
      // address, without a redirect to `/de/`.
      // Then the page for an address the site does not have (src/routes/[...404].tsx), once in each language:
      // 404.html in English, and de/404.html and the others each in their own. The host serves the nearest 404.html
      // above an unknown address, with the status 404 (../specimen/cloudflare.config.ts), so an address under a
      // language gets that language's.
      prerender: {
        routes: [...LOCALES.map(route), ...LOCALES.map(missing)],
        autoSubfolderIndex: false,
      },
    }),
  ],
  build: {
    cssMinify: true,
    // Browsers with native light-dark(). For older targets the minifier lowers light-dark() to variables that
    // freeze at the theme of the element that defines them (opencode.ai's vite.config.ts).
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
  },
})
