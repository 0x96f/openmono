import { pages } from "~/content/pages"

export type Family = "openmono" | "nerd" | "kinky"

/**
 * The three families: each one's name, its fonts (public/fonts, from script/fonts.py) and its head. The site is one
 * page, OpenMono's: OpenMono Nerd and OpenMono Kinky are sections of it. Their own pages are removed for now (the
 * routes are in git history, at "Rework the website as one page"), so only OpenMono has an address.
 */
export const families = {
  openmono: {
    name: "OpenMono",
    nav: "OpenMono",
    fonts: ["OpenMono"],
    title: "OpenMono",
    // The page's description: src/content/pages.ts has its source, which the translations are made from.
    description: pages.openmono.description,
  },
  nerd: {
    name: "OpenMono Nerd",
    nav: "Nerd",
    fonts: ["OpenMonoNerd"],
    title: "OpenMono Nerd",
    description: "OpenMono Nerd is OpenMono for terminals: 10,876 icons from 16 sets, and every character one cell wide.",
  },
  kinky: {
    name: "OpenMono Kinky",
    nav: "Kinky",
    // The eleven letters show OpenMono's beside them.
    fonts: ["OpenMonoKinky", "OpenMono"],
    title: "OpenMono Kinky",
    description:
      "OpenMono Kinky is OpenMono with a little kink: eleven letters get curves, tails and loops, in 90 styles with the same cells and ligatures.",
  },
} satisfies Record<Family, { name: string; nav: string; fonts: string[]; title: string; description: string }>
