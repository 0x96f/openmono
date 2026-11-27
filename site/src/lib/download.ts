import { site } from "~/lib/site"

/**
 * Where the Download button and the In use screens' download links go: one zip with all three families, the
 * `OpenMonoAll.zip` asset of the latest release. The address is the same for every release, and a click downloads it.
 */
export const downloadUrl = () => `${site.release}/download/OpenMonoAll.zip`

/** The family's own name, for the screens' answers: OpenMono, OpenMono Nerd or OpenMono Kinky. */
export function fontName() {
  const family = typeof document === "undefined" ? undefined : document.documentElement.dataset.family
  return family === "nerd" ? "OpenMono Nerd" : family === "kinky" ? "OpenMono Kinky" : "OpenMono"
}
