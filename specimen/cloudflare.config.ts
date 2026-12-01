import { bindings, defineConfig } from "cf/config"

// The specimen as a static Worker. `--mode dev` deploys openmono-dev-site on dev.openmono.com in anomaly-dev;
// `--mode production` deploys openmono-production-site on openmono.com. cf detaches any custom domain not
// listed here, so list every one.
export default defineConfig(({ mode }) => {
  if (mode !== "dev" && mode !== "production") throw new Error(`Unknown deploy mode: ${mode}`)
  const dev = mode === "dev"
  return {
    accountId: dev ? "d8e944f537ceef3f06a5bd3aec1d7a53" : "15d29c8639fd3733b1b5486a2acfd968",
    worker: {
      name: `openmono-${mode}-site`,
      compatibilityDate: "2026-10-13",
      env: { ASSETS: bindings.assets() },
      // An unknown address gets the nearest 404.html above it, with the status 404 (the site writes one for each
      // language: 404.html, de/404.html, …). Without this it gets an empty 404.
      assets: { notFoundHandling: "404-page" },
      domains: [dev ? "dev.openmono.com" : "openmono.com"],
      workersDev: false,
      previewUrls: false,
    },
  }
})
