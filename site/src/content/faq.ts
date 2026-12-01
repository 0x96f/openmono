import { alternates, kinky, widths } from "~/content/facts"
import { englishCopy, n } from "~/content/numbers"
import type { Family } from "~/lib/families"
import { site } from "~/lib/site"

/**
 * The questions and answers: the FAQ at the foot of the page (components/faq.tsx) and the FAQ of its Markdown
 * (script/agents.ts). The answers are in the Markdown subset of rich.ts. The site is one page, so only `openmono` is
 * drawn. The `nerd` and `kinky` lists are the FAQs of the two pages that are removed for now: they stay for when
 * those pages come back, and the tests still check their numbers.
 *
 * `questions` is the source: English, by a name that stays the same when the wording changes (the translations are
 * kept by it, src/i18n/source.ts), with every number a placeholder from numbers.ts (`${n.styles}`). `faq` is the
 * same questions as English text, in their order.
 */
export type Question = [question: string, answer: string]
type Entry = { question: string; answer: string }

const iosevka = "[Iosevka](https://github.com/be5invis/Iosevka)"
const team = "[Anomaly](https://anoma.ly), the team behind [OpenCode](https://opencode.ai)"
const license = `[SIL Open Font License 1.1](${site.license})`

const free = `Yes. It is free under the ${license}, for personal, open source and commercial work alike.
  Set it as your editor or terminal font, ship it in an app, serve it on a website, or use it in print and graphics.
  You can bundle it and change it. The one thing you can't do is sell the fonts on their own.`

const whatIsNerd: Entry = {
  question: "What is OpenMono Nerd?",
  answer: `OpenMono for terminals: ${n.icons} icons from ${n.iconSets} Nerd Fonts sets, every character one cell wide,
  in ${n.nerdStyles} styles.`,
}

const whatIsKinky: Entry = {
  question: "What is OpenMono Kinky?",
  answer: `OpenMono with a little kink: curves, tails and loops. Eleven letters have alternate shapes as their defaults. The
  ${n.styles} styles, the cells and the ligatures are the same, and it installs beside OpenMono.`,
}

// "`100%` for Normal, … and `50%` for UltraCondensed"
const stretches = widths
  .map(([name, stretch], index) => `${index === widths.length - 1 ? "and " : ""}\`${stretch}\` for ${name}`)
  .join(", ")
  .replace(", and ", " and ")

const openmonoQuestions = {
  free: {
    question: "Can I use OpenMono for free?",
    answer: free,
  },
  made: {
    question: "Who made OpenMono?",
    answer: `${team}, with Punch, its type editor for monospace fonts. OpenMono is a custom build of ${iosevka}, not a new
    drawing: its letters are Iosevka's own shapes. What changes is which shapes it uses, how they are spaced, and
    what ships with them.

    - **Shapes.** Iosevka offers several forms of most characters. OpenMono fixes 92 of those choices for one
      consistent look, such as a dotted zero, a serifed i and l, and an f with a flat hook.
    - **Proportions.** The cell is wider: ${n.cell} units in the normal width, where Iosevka's default is 500.
      The cap height is ${n.capHeight}, the x-height is ${n.xHeight}, and the italic leans
      ${n.italicAngle}. Five widths go from ${n.cell} down to ${n.narrowCell}.
    - **Ligatures.** OpenMono has its own set of ${n.ligatures} in place of Iosevka's. Each one keeps the cells
      of the characters you type, the strict \`===\` has three lines, and shifts such as \`<<\` and \`>>\` stay
      plain.
    - **Alternates.** Four optional letters, \`${alternates[0][0]}\` to \`${alternates[3][0]}\`, in place of
      Iosevka's many character variants and stylistic sets.
    - **Accents and dots.** Letters with two accents, as in Vietnamese, are redrawn so both marks fit. Accents are
      lighter in the heavy weights, and dots are heavier in the light ones, so they stay clear at small sizes.
    - **Families.** OpenMono Nerd adds ${n.icons} icons and makes every character one cell wide, for
      terminals. OpenMono Kinky changes eleven letters.
    - **Files.** All ${n.styles} styles come ready to use, as TTF and WOFF2. To get the same result from Iosevka, you
      would write the build plan and build it yourself.

    If you like Iosevka as it comes, use Iosevka. OpenMono is one opinionated configuration of it, under the same
    license.`,
  },
  what: {
    question: "What is OpenMono?",
    answer: `The open source mono font: ${n.styles} styles in nine weights and five widths, upright and italic, with
    ${n.ligatures} code ligatures that keep their cells. It is free for anyone. Anomaly made it for OpenCode.`,
  },
  nerd: whatIsNerd,
  kinky: whatIsKinky,
  where: {
    question: "Which family do I use where?",
    answer: "OpenMono in your editor and OpenMono Nerd in your terminal. The Download button gets all three families in one zip.",
  },
  ligatures: {
    question: "How do I turn the ligatures off?",
    answer: `The ${n.ligatures} ligatures are in \`calt\` and are on by default. Set \`"calt" 0\` to turn them off, for
    example \`font-feature-settings: "calt" 0\` in CSS.`,
  },
  width: {
    question: "How do I use a narrower width?",
    answer: `In an editor or a terminal, put the width in the family name, for example \`OpenMono Condensed\`. On the web,
    set \`font-stretch\`: ${stretches}.`,
  },
  variable: {
    question: "Is there a variable font?",
    answer: `No. Each of the ${n.styles} styles is its own file, drawn on its own, not blended from a few masters. On the web,
    load only the files you use, with one \`@font-face\` rule for each.`,
  },
  users: {
    question: "Who uses OpenMono?",
    answer: `[OpenCode](https://opencode.ai) sets its desktop and mobile apps, its website, its docs and its Console in
    OpenMono, and recommends OpenMono Nerd for its terminal app. [OpenTUI](https://opentui.com) uses it on its site
    too.`,
  },
} satisfies Record<string, Entry>

const nerdQuestions = {
  free: {
    question: "Can I use OpenMono Nerd for free?",
    answer: `${free} The icons come from the sets that Nerd Fonts collects, each under its own license.`,
  },
  made: {
    question: "Who made OpenMono Nerd?",
    answer: `${team}. It is OpenMono, which builds on ${iosevka}, with ${n.icons} icons from the ${n.iconSets} icon sets that Nerd Fonts collects, and every character
    set to one cell for terminals. It is built with Punch, Anomaly's type editor for monospace fonts.`,
  },
  different: {
    question: "How is it different from OpenMono?",
    answer: `It adds the icons, and every character is one cell wide, so columns hold in a terminal. It comes in
    ${n.nerdStyles} styles: Regular, Bold, Italic and Bold Italic. The letters and the ligatures are
    OpenMono's.`,
  },
  ligatures: {
    question: "How do I turn the ligatures off?",
    answer: `The ${n.ligatures} ligatures are in \`calt\` and are on by default. Turn them off with \`"calt" 0\`, or
    with your terminal's setting under Set it up.`,
  },
  kinky: whatIsKinky,
  where: {
    question: "Which family do I use where?",
    answer: "OpenMono Nerd in your terminal and OpenMono in your editor. The Download button gets all three families in one zip.",
  },
} satisfies Record<string, Entry>

const kinkyQuestions = {
  free: {
    question: "Can I use OpenMono Kinky for free?",
    answer: free,
  },
  made: {
    question: "Who made OpenMono Kinky?",
    answer: `${team}. It is OpenMono, which builds on ${iosevka}, with eleven letters given a turn: a tail, a loop, a slash or a second storey. It is built with Punch, Anomaly's type editor
    for monospace fonts.`,
  },
  different: {
    question: "How is it different from OpenMono?",
    answer: `Eleven letters change: ${kinky.letters.slice(0, -1).join(", ")} and ${kinky.letters.at(-1)}. The ${n.styles}
    styles, the cells and the ligatures are OpenMono's, and its own family name, OpenMono Kinky, lets it
    install next to OpenMono.`,
  },
  ligatures: {
    question: "How do I turn the ligatures off?",
    answer: `The ${n.ligatures} ligatures are in \`calt\` and are on by default. Set \`"calt" 0\` to turn them off.`,
  },
  characters: {
    question: "Which characters does it have?",
    answer: `${n.characters} in every style: Latin with Vietnamese and IPA, Greek, Cyrillic and Armenian.`,
  },
  nerd: whatIsNerd,
  get: {
    question: "Where do I get it?",
    answer: "The Download button gets all three families, OpenMono, OpenMono Nerd and OpenMono Kinky, in one zip.",
  },
} satisfies Record<string, Entry>

/** The source, by family and by name. */
export const questions = { openmono: openmonoQuestions, nerd: nerdQuestions, kinky: kinkyQuestions }

const list = (entries: Record<string, Entry>): Question[] =>
  Object.values(englishCopy(entries)).map((entry) => [entry.question, entry.answer])

/** The questions as English text, in their order. */
export const faq: Record<Family, Question[]> = {
  openmono: list(openmonoQuestions),
  nerd: list(nerdQuestions),
  kinky: list(kinkyQuestions),
}
