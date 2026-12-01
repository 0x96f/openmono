import { rmSync } from "node:fs"
import path from "node:path"
import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig, type Plugin } from "vite"

// The site is site/ (SolidStart), which builds to static files in site/.output/public. This build wraps those
// files as a Worker's assets: it writes Build Output for `cf deploy --prebuilt` to specimen/.cloudflare/output,
// where the deploy workflow reads it. specimen/cloudflare.config.ts names the Worker and its domain.
const empty = "\0openmono:empty"

// The Worker has no code of its own, so the build has an empty entry and writes none of it.
const assetsOnly = (): Plugin => ({
  name: "openmono-assets-only",
  resolveId: (id) => (id === "openmono:empty" ? empty : undefined),
  load: (id) => (id === empty ? "" : undefined),
  generateBundle(_, bundle) {
    Object.keys(bundle).forEach((name) => delete bundle[name])
  },
  // The site's build manifest (site/.output/public/.vite) comes with the public files. No page reads it, so it is not
  // served.
  writeBundle(options) {
    if (options.dir) rmSync(path.join(options.dir, ".vite"), { recursive: true, force: true })
  },
})

export default defineConfig({
  root: "specimen",
  publicDir: "../site/.output/public",
  plugins: [cloudflare(), assetsOnly()],
  build: { rollupOptions: { input: "openmono:empty" } },
})
