import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"

// specimen/ is the site. The build writes Build Output for `cf deploy --prebuilt` to specimen/.cloudflare/output.
export default defineConfig(({ command }) => ({
  root: "specimen",
  plugins: command === "build" ? [cloudflare()] : [],
}))
