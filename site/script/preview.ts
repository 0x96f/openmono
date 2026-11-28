// Serves the built site (.output/public) as the Worker's assets would: every page is prerendered, so no server code
// runs. `vite preview` would start Wrangler through npx instead.
import path from "node:path"

const root = path.join(import.meta.dir, "..", ".output", "public")
const port = Number(process.env.PORT ?? 4173)
// As public/_headers sets them on Cloudflare: the Markdown pages, llms.txt and robots.txt (script/agents.ts).
const types: Record<string, string> = { ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8" }

Bun.serve({
  port,
  async fetch(request) {
    const pathname = decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "")
    if (pathname === "/_headers") return new Response("Not found", { status: 404 })
    const candidates = [path.join(root, pathname), path.join(root, pathname, "index.html"), `${path.join(root, pathname)}.html`]
    for (const candidate of candidates) {
      if (!candidate.startsWith(root)) break
      const file = Bun.file(candidate)
      if (!(await file.exists()) || (await file.stat()).isDirectory()) continue
      const type = types[path.extname(candidate)]
      return new Response(file, type ? { headers: { "Content-Type": type } } : undefined)
    }
    // As the Worker's "404-page" handling (../../specimen/cloudflare.config.ts): the nearest 404.html above the
    // address, with the status 404, so an address under a language gets that language's.
    for (let folder = pathname; folder; ) {
      folder = folder.slice(0, folder.lastIndexOf("/"))
      const missing = Bun.file(path.join(root, folder, "404.html"))
      if (await missing.exists()) return new Response(missing, { status: 404 })
    }
    return new Response("Not found", { status: 404 })
  },
})

console.log(`http://127.0.0.1:${port}/`)
