// Writes the site for readers that can't see it into public/: the page as Markdown (index.md),
// llms.txt, llms-full.txt, robots.txt, sitemap.xml, humans.txt, licenses.txt and .well-known/security.txt. The text is in
// src/content/markdown.ts and src/content/text-files.ts, from the data the pages draw. `bun run dev` and
// `bun run build` run this first; in dev, vite.config.ts runs it again when the content changes. The files are not
// committed (.gitignore).
import path from "node:path"
import { files } from "~/content/markdown"

const out = path.join(import.meta.dir, "..", "public")
const written = await Promise.all(
  Object.entries(files()).map(async ([name, text]) => {
    await Bun.write(path.join(out, name), text)
    return `${name} ${(text.length / 1000).toFixed(1)}k`
  }),
)
console.log(`agents: ${written.join(", ")}`)
