import { englishCopy, n } from "~/content/numbers"

/**
 * Each family's own copy: the page's description, the hero's lead, the counts under it and the sentence under each
 * section's title. The page draws `openmono`, and the leads of `nerd` and `kinky` over their two sections;
 * script/agents.ts writes the same sentences into the page's Markdown, with the counts and the sentences of Nerd and
 * Kinky. Their pages are removed for now. Rich copy is in the Markdown subset of rich.ts.
 *
 * `copy` is the source: English, with every number a placeholder from numbers.ts (`${n.styles}`), which is what the
 * translations are made from (src/i18n/source.ts). `pages` is the same copy as English text.
 */
export const copy = {
  openmono: {
    // The page's title after "OpenMono · ", and its description: the head, the link previews and the Markdown.
    title: "The open source mono font",
    description: `OpenMono is a free, open source mono font: ${n.styles} styles in ${n.weights} weights and ${n.widths} widths, ${n.ligatures} code ligatures, plus OpenMono Nerd for terminals and OpenMono Kinky.`,
    // The link preview's card, for a reader who can't see it: {{title}} is the page's title after "OpenMono · ".
    imageAlt: "OpenMono, set large over its metric lines, with “{{title}}” below.",
    lead: "The open source mono font. Free for anything.",
    about: [
      `**OpenMono is the open source mono font, 100% free for anyone.** It's for everyone who sets type in mono, from
      the terminal and the editor to apps, the web and graphics.`,
      `[Anomaly](https://anoma.ly) made OpenMono for [OpenCode](https://opencode.ai), the open source coding agent
      for the terminal, desktop, phone and web. It is built on [Iosevka](https://github.com/be5invis/Iosevka).`,
    ],
    // Each label reads on after its number, "90 styles", so it is typed in lower case (a language that capitalises
    // its nouns types them so). The Markdown capitalises it at the start of its line.
    counts: {
      styles: ["styles", n.styles],
      weights: ["weights", n.weights],
      widths: ["widths", n.widths],
      ligatures: ["ligatures", n.ligatures],
      alternates: ["alternates", n.alternates],
      characters: ["characters", n.characters],
    },
    sections: {
      weights: "Nine weights, Thin to Black. Each one is drawn on its own.",
      widths: `Five widths. The cell narrows from ${n.cell} to ${n.narrowCell} units.`,
      ligatures: `${n.ligatures} code ligatures, on by default.`,
      alternates: "Four optional letters, off by default.",
      letters: "Letters, figures and signs, each on the same cell.",
      characters: `${n.characters} characters in six scripts, plus symbols.`,
    },
  },
  nerd: {
    lead: `OpenMono for the terminal. ${n.icons} icons, one cell each.`,
    counts: {
      icons: ["icons", n.icons],
      iconSets: ["icon sets", n.iconSets],
      characters: ["characters", n.nerdCharacters],
      styles: ["styles", n.nerdStyles],
      ligatures: ["ligatures", n.ligatures],
      cell: ["cell each", "1"],
    },
    sections: {
      icons: `${n.icons} icons from the sets that Nerd Fonts collects: Powerline, git, file types, systems, weather and status. Every one fits its cell.`,
      terminal:
        "Every character is one cell, so columns hold. That includes the arrows and the ellipsis, which are two cells wide in OpenMono.",
      styles: "Four styles for the terminal: Regular, Bold, Italic and Bold Italic. The letters and the ligatures are OpenMono's.",
    },
  },
  kinky: {
    lead: "OpenMono with a little kink: curves, tails and loops.",
    counts: {
      letters: ["letters with a kink", n.kinkyLetters],
      styles: ["styles", n.styles],
      weights: ["weights", n.weights],
      widths: ["widths", n.widths],
      ligatures: ["ligatures", n.ligatures],
      characters: ["characters", n.characters],
    },
    sections: {
      letters:
        "Each one is OpenMono's letter with a turn in it: a tail, a loop, a slash or a second storey. OpenMono's letter is on the left.",
      weights: "All nine weights of OpenMono, Thin to Black.",
      widths: `Five widths, from a cell of ${n.cell} units down to ${n.narrowCell}.`,
      code: `The same cells and the same ${n.ligatures} ligatures as OpenMono, so it drops into any editor.`,
    },
  },
} satisfies Record<string, { title?: string; description?: string; imageAlt?: string; lead: string; about?: [string, string]; counts: Record<string, [string, string]>; sections: Record<string, string> }>

/**
 * The specimen's sample lines, set large in the font: one for each weight, in the weights' order (Thin is 1, Black
 * is 9), and one for the widths, the same at each width. `short` is the line a phone shows, so the row stays on one
 * line at the same size. Each language has its own (src/i18n/source.ts): short lines, about as long as these.
 */
export const samples = {
  weights: {
    sample: {
      "1": "Stand in the box. Hold still.",
      "2": "Run every character past me.",
      "3": "Thin when I come in.",
      "4": "Same cell for every letter.",
      "5": "I don't blink.",
      "6": "Pack the line, then lean on it.",
      "7": "Two signs tied in one.",
      "8": "Ninety cuts, one face.",
      "9": "Black on the one.",
    },
    short: {
      "1": "Hold still.",
      "2": "Run it past me.",
      "3": "Thin coming in.",
      "4": "One cell each.",
      "5": "I don't blink.",
      "6": "Pack the line.",
      "7": "Two tied in one.",
      "8": "Ninety cuts.",
      "9": "Black on the one.",
    },
  },
  widths: {
    sample: "Wide to tight, straight face.",
    short: "Wide to tight.",
  },
}

const text = englishCopy(copy)
const counts = (items: Record<string, [string, string]>) => Object.values(items)

/** The copy as English text, each family's counts in their order. */
export const pages = {
  openmono: { ...text.openmono, counts: counts(text.openmono.counts) },
  nerd: { ...text.nerd, counts: counts(text.nerd.counts) },
  kinky: { ...text.kinky, counts: counts(text.kinky.counts) },
}
