import { alternates, characters, count, kinky, ligatures, nerd, styles, weights, widths } from "~/content/facts"

/**
 * Each family's own copy: the hero's lead, the counts under it and the sentence under each section's title. The
 * page draws `openmono`, and the leads of `nerd` and `kinky` over their two sections; script/agents.ts writes the
 * same sentences into the page's Markdown, with the counts and the sentences of Nerd and Kinky. Their pages are
 * removed for now. Rich copy is in the Markdown subset of rich.ts.
 */
export const pages = {
  openmono: {
    lead: "The open source mono font. Free for anything.",
    about: [
      `**OpenMono is the open source mono font, 100% free for anyone.** It's for everyone who sets type in mono, from
      the terminal and the editor to apps, the web and graphics. One family covers it all, in a prompt, a product or a
      poster.`,
      `[Anomaly](https://anoma.ly) made OpenMono for [OpenCode](https://opencode.ai), the open source coding agent
      for the terminal, desktop, phones and web. It is built on [Iosevka](https://github.com/be5invis/Iosevka), with
      ${styles} styles, ${ligatures.length} code ligatures and a terminal family where every character is one cell
      wide.`,
    ],
    counts: [
      ["Styles", String(styles)],
      ["Weights", String(weights.length)],
      ["Widths", String(widths.length)],
      ["Ligatures", String(ligatures.length)],
      ["Alternates", String(alternates.length)],
      ["Characters", count(characters.openmono)],
    ],
    sections: {
      weights: "Nine weights, Thin to Black. Each one is drawn on its own.",
      widths: `Five widths. The cell narrows from ${widths[0][2]} to ${widths[4][2]} units.`,
      ligatures: `${ligatures.length} code ligatures, on by default.`,
      alternates: "Four optional letters, off by default.",
      letters: "Letters, figures and signs, each on the same cell.",
      characters: `${count(characters.openmono)} characters in six scripts, plus symbols.`,
    },
  },
  nerd: {
    lead: `OpenMono for the terminal. ${count(nerd.icons)} icons, one cell each.`,
    counts: [
      ["Icons", count(nerd.icons)],
      ["Icon sets", String(nerd.sets.length)],
      ["Characters", count(characters.nerd)],
      ["Styles", String(nerd.styles.length)],
      ["Ligatures", String(ligatures.length)],
      ["Cell each", "1"],
    ],
    sections: {
      icons: `${count(nerd.icons)} icons from the sets that Nerd Fonts collects: Powerline, git, file types, systems, weather and status. Every one fits its cell.`,
      terminal:
        "Every character is one cell, so columns hold. That includes the arrows and the ellipsis, which are two cells wide in OpenMono.",
      styles: "Four styles for the terminal: Regular, Bold, Italic and Bold Italic. The letters and the ligatures are OpenMono's.",
    },
  },
  kinky: {
    lead: "OpenMono with a little kink. Eleven letters get curves, tails and loops.",
    counts: [
      ["Letters with a kink", String(kinky.letters.length)],
      ["Styles", String(styles)],
      ["Weights", String(weights.length)],
      ["Widths", String(widths.length)],
      ["Ligatures", String(ligatures.length)],
      ["Characters", count(characters.openmono)],
    ],
    sections: {
      letters:
        "Each one is OpenMono's letter with a turn in it: a tail, a loop, a slash or a second storey. OpenMono's letter is on the left.",
      weights: "All nine weights of OpenMono, Thin to Black.",
      widths: `Five widths, from a cell of ${widths[0][2]} units down to ${widths[4][2]}.`,
      code: `The same cells and the same ${ligatures.length} ligatures as OpenMono, so it drops into any editor.`,
    },
  },
} satisfies Record<string, { lead: string; about?: [string, string]; counts: [string, string][]; sections: Record<string, string> }>
