import { alternates, characters, count, kinky, ligatures, metrics, nerd, styles, widths } from "~/content/facts"
import type { Family } from "~/lib/families"

/**
 * The questions and answers: the FAQ at the foot of the page (components/faq.tsx) and the FAQ of its Markdown
 * (script/agents.ts). The answers are in the Markdown subset of rich.ts. The site is one page, so only `openmono` is
 * drawn. The `nerd` and `kinky` lists are the FAQs of the two pages that are removed for now: they stay for when
 * those pages come back, and the tests still check their numbers.
 */
export type Question = [question: string, answer: string]

const iosevka = "[Iosevka](https://github.com/be5invis/Iosevka)"
const team = "[Anomaly](https://anoma.ly), the team behind [OpenCode](https://opencode.ai)"

const free = `Yes. It is free under the SIL Open Font License 1.1, for personal, open source and commercial work alike.
  Set it as your editor or terminal font, ship it in an app, serve it on a website, or use it in print and graphics.
  You can bundle it and change it. The one thing you can't do is sell the fonts on their own.`

const whatIsNerd: Question = [
  "What is OpenMono Nerd?",
  `OpenMono for terminals: ${count(nerd.icons)} icons from ${nerd.sets.length} Nerd Fonts sets, every
  character one cell wide, in ${nerd.styles.length} styles.`,
]

const whatIsKinky: Question = [
  "What is OpenMono Kinky?",
  `OpenMono with a little kink. Eleven letters get curves, tails and loops as their default shapes. The
  ${styles} styles, the cells and the ligatures are the same, and it installs beside OpenMono.`,
]

// "`100%` for Normal, … and `50%` for UltraCondensed"
const stretches = widths
  .map(([name, stretch], index) => `${index === widths.length - 1 ? "and " : ""}\`${stretch}\` for ${name}`)
  .join(", ")
  .replace(", and ", " and ")

export const faq: Record<Family, Question[]> = {
  openmono: [
    ["Can I use OpenMono for free?", free],
    [
      "Who made OpenMono?",
      `${team}, with Punch, its type editor for monospace fonts. OpenMono is a custom build of ${iosevka}, not a new
      drawing: its letters are Iosevka's own shapes. What changes is which shapes it uses, how they are spaced, and
      what ships with them.

      - **Shapes.** Iosevka offers several forms of most characters. OpenMono fixes 92 of those choices for one
        consistent look, such as a dotted zero, a serifed i and l, and an f with a flat hook.
      - **Proportions.** The cell is wider: ${widths[0][2]} units in the normal width, where Iosevka's default is 500.
        The cap height is ${metrics.capHeight}, the x-height is ${metrics.xHeight}, and the italic leans
        ${metrics.italicAngle}. Five widths go from ${widths[0][2]} down to ${widths[4][2]}.
      - **Ligatures.** OpenMono has its own set of ${ligatures.length} in place of Iosevka's. Each one keeps the cells
        of the characters you type, the strict \`===\` has three lines, and shifts such as \`<<\` and \`>>\` stay
        plain.
      - **Alternates.** Four optional letters, \`${alternates[0][0]}\` to \`${alternates[3][0]}\`, in place of
        Iosevka's many character variants and stylistic sets.
      - **Accents and dots.** Letters with two accents, as in Vietnamese, are redrawn so both marks fit. Accents are
        lighter in the heavy weights, and dots are heavier in the light ones, so they stay clear at small sizes.
      - **Families.** OpenMono Nerd adds ${count(nerd.icons)} icons and makes every character one cell wide, for
        terminals. OpenMono Kinky changes eleven letters.
      - **Files.** All ${styles} styles come ready to use, as TTF and WOFF2. To get the same result from Iosevka, you
        would write the build plan and build it yourself.

      If you like Iosevka as it comes, use Iosevka. OpenMono is one opinionated configuration of it, under the same
      license.`,
    ],
    whatIsNerd,
    whatIsKinky,
    [
      "Which family do I use where?",
      "OpenMono in your editor and OpenMono Nerd in your terminal. The Download button gets all three families in one zip.",
    ],
    [
      "How do I turn the ligatures off?",
      `The ${ligatures.length} ligatures are in \`calt\` and are on by default. Set \`"calt" 0\` to turn them off, for
      example \`font-feature-settings: "calt" 0\` in CSS.`,
    ],
    [
      "How do I use a narrower width?",
      `In an editor or a terminal, put the width in the family name, for example \`OpenMono Condensed\`. On the web,
      set \`font-stretch\`: ${stretches}.`,
    ],
    [
      "Is there a variable font?",
      `No. Each of the ${styles} styles is its own file, drawn on its own, not blended from a few masters. On the web,
      load only the files you use, with one \`@font-face\` rule for each.`,
    ],
    [
      "Who uses OpenMono?",
      `[OpenCode](https://opencode.ai) sets its desktop and mobile apps, its website, its docs and its Console in
      OpenMono, and recommends OpenMono Nerd for its terminal app. [OpenTUI](https://opentui.com) uses it on its site
      too.`,
    ],
  ],
  nerd: [
    [
      "Can I use OpenMono Nerd for free?",
      `${free} The icons come from the sets that Nerd Fonts collects, each under its own license.`,
    ],
    [
      "Who made OpenMono Nerd?",
      `${team}. It is OpenMono, which builds on ${iosevka}, with ${count(nerd.icons)} icons from the ${nerd.sets.length} icon sets that Nerd Fonts collects, and every character
      set to one cell for terminals. It is built with Punch, Anomaly's type editor for monospace fonts.`,
    ],
    [
      "How is it different from OpenMono?",
      `It adds the icons, and every character is one cell wide, so columns hold in a terminal. It comes in
      ${nerd.styles.length} styles: Regular, Bold, Italic and Bold Italic. The letters and the ligatures are
      OpenMono's.`,
    ],
    [
      "How do I turn the ligatures off?",
      `The ${ligatures.length} ligatures are in \`calt\` and are on by default. Turn them off with \`"calt" 0\`, or
      with your terminal's setting under Set it up.`,
    ],
    whatIsKinky,
    [
      "Which family do I use where?",
      "OpenMono Nerd in your terminal and OpenMono in your editor. The Download button gets all three families in one zip.",
    ],
  ],
  kinky: [
    ["Can I use OpenMono Kinky for free?", free],
    [
      "Who made OpenMono Kinky?",
      `${team}. It is OpenMono, which builds on ${iosevka}, with eleven letters given a turn: a tail, a loop, a slash or a second storey. It is built with Punch, Anomaly's type editor
      for monospace fonts.`,
    ],
    [
      "How is it different from OpenMono?",
      `Eleven letters change: ${kinky.letters.slice(0, -1).join(", ")} and ${kinky.letters.at(-1)}. The ${styles}
      styles, the cells and the ligatures are OpenMono's, and its own family name, OpenMono Kinky, lets it
      install next to OpenMono.`,
    ],
    [
      "How do I turn the ligatures off?",
      `The ${ligatures.length} ligatures are in \`calt\` and are on by default. Set \`"calt" 0\` to turn them off.`,
    ],
    [
      "Which characters does it have?",
      `${count(characters.openmono)} in every style: Latin with Vietnamese and IPA, Greek, Cyrillic and Armenian.`,
    ],
    whatIsNerd,
    [
      "Where do I get it?",
      "The Download button gets all three families, OpenMono, OpenMono Nerd and OpenMono Kinky, in one zip.",
    ],
  ],
}
