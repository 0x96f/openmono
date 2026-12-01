/**
 * The facts of the three families, written once: the pages draw them, script/agents.ts writes them into the Markdown
 * pages, and test/agents.test.ts checks every number in the copy against them.
 */

/**
 * The latest release of the fonts, which the Download button gets: its version, the day it was published (UTC) and
 * the size of `OpenMonoAll.zip` in bytes. Update all three with each release (`gh release view --repo
 * anomalyco/openmono --json tagName,publishedAt,assets`). The day also dates humans.txt and security.txt, so a
 * build of the same release writes the same files.
 */
export const release = { version: "1.001", date: "2026-11-28", zipBytes: 112_999_476 }

/** The zip's size in whole megabytes (1,000,000 bytes), as the page and the Markdown write it: 113. */
export const zipMegabytes = Math.round(release.zipBytes / 1_000_000)

/** The nine weights and their CSS `font-weight`. */
export const weights = [
  ["Thin", 100],
  ["ExtraLight", 200],
  ["Light", 300],
  ["Regular", 400],
  ["Medium", 500],
  ["SemiBold", 600],
  ["Bold", 700],
  ["ExtraBold", 800],
  ["Black", 900],
] as const

/** The five widths: the CSS `font-stretch` and the cell's width, in units of 1000. */
export const widths = [
  ["Normal", "100%", 600],
  ["SemiCondensed", "87.5%", 562],
  ["Condensed", "75%", 525],
  ["ExtraCondensed", "62.5%", 488],
  ["UltraCondensed", "50%", 450],
] as const

/** Upright and italic for every weight and width. */
export const styles = weights.length * widths.length * 2

/** In units of 1000 to the em. */
export const metrics = { capHeight: 690, xHeight: 520, descender: -220, italicAngle: "11.8°" }

/** Characters in every style of OpenMono and OpenMono Kinky, and of OpenMono Nerd with its icons. */
export const characters = { openmono: 3527, nerd: 14429 }

/**
 * The OpenCode logo, a character of every style of the three families since 1.001: one colour, the text's, one cell
 * wide and as tall as a capital. It is in a private-use plane, so it has no name of its own.
 */
export const logo = "\u{10C0DE}"

/** The 55 ligatures as typed, in the README's groups. All are in `calt`. */
export const ligatureGroups = [
  ["Arrows", ["->", "-->", "--->", "->>", "<-", "<--", "<<-", "<->", "<-->", "=>", "==>", "=>>", "<==", "<=>", "<==>", ">->", "<-<", ">=>", "<=<"]],
  ["Equality and comparison", ["==", "===", "!=", "!==", "!===", "<=", ">=", "<>"]],
  ["Logic and pipes", ["||", "|||", "|>", "<|", "<|>"]],
  ["Comments and tags", ["*/", "<!--", "<!---", "</", "/>", "</>"]],
  ["Punctuation runs", ["::", ":::", ":=", "=:", ":-", ":+", "<:", ":>", "<*", "*>", "<*>", "+++", "---", "___", "###"]],
  ["Markdown checkboxes", ["- [ ]", "- [x]"]],
] as const

export const ligatures = ligatureGroups.flatMap(([, items]) => [...items])

/** Two pairs the same feature draws closer together. */
export const closer = ["//", "??"]

// The page's grid: the two task-list boxes are five characters wide, so two closer pairs stand in their place.
export const ligatureGrid = [...ligatureGroups.slice(0, -1).flatMap(([, items]) => [...items]), ...closer]

/** These stay plain, so code reads as typed. */
export const plain = ["<<", ">>", "<<<", ">>>", "<<=", ">>="]

/** The four optional letters: the feature, the letter, the alternate and the default shape. */
export const alternates = [
  ["cv01", "0", "Zero with a tall slash", "Zero with a dot"],
  ["cv02", "a", "Single-storey a", "Double-storey a"],
  ["cv03", "f", "Tailed f", "f with a flat hook"],
  ["cv04", "g", "Double-storey g", "Single-storey g"],
] as const

/** The six scripts: each one's line, and the shorter one a phone shows on one line. */
export const scripts: [name: string, sample: string, short?: string][] = [
  ["Latin", "Ångström, Łódź, Ærø, Señor", "Ærø, Łódź, Señor"],
  ["Vietnamese", "Kiểu chữ đứng thẳng", "Kiểu chữ thẳng"],
  ["IPA", "/ˈoʊpən ˈmɒnoʊ/"],
  ["Greek", "Ένα κελί για κάθε γράμμα", "Ένα κελί"],
  ["Cyrillic", "Одна клетка на букву", "Одна клетка"],
  ["Armenian", "Տառատեսակ"],
]

export const symbols = [
  ["Arrows", "←↑→↓↔↕↖↗↘↙⇐⇒⇔↩↪↺↻"],
  ["Maths", "≤≥≠≈≡∞√∑∏∫∂∆∇±×÷∈∉∩∪⊂⊃∀∃¬∧∨"],
  ["Box drawing", "┌─┐│└┘├┤┬┴┼═║╔╗╚╝╭╮╯╰"],
  ["Blocks and shapes", "░▒▓█▀▄▌▐▲▼◀▶●○◆◇■□"],
  ["Keys", "⌘⌥⇧⌃⏎⌫⎋⇥"],
  ["Signs", "€£¥¢₹₽₩₿§¶†‡•…°‰©"],
] as const

/** OpenMono Nerd: the icons, the sets they come from and its four styles. */
export const nerd = {
  icons: 10876,
  sets: [
    "Codicons",
    "Devicons",
    "Fira Code progress indicators",
    "Font Awesome",
    "Font Awesome Extension",
    "Font Logos",
    "Hack extra glyphs",
    "Material Design Icons",
    "Nerd Fonts' own icons",
    "Octicons",
    "Pomicons",
    "Power Symbols",
    "Powerline Extra Symbols",
    "Powerline Symbols",
    "Seti-UI",
    "Weather Icons",
  ],
  styles: ["Regular", "Bold", "Italic", "Bold Italic"],
}

/** OpenMono Kinky: the eleven letters that change, and what each becomes. */
export const kinky = {
  letters: ["0", "Q", "a", "f", "g", "i", "l", "k", "q", "x", "y"],
  shapes: [
    ["0", "A zero with a tall slash"],
    ["Q", "A Q with a curly tail"],
    ["a", "A single-storey a"],
    ["f", "A tailed f"],
    ["g", "A double-storey g"],
    ["i l", "An i and an l, serifed, with diagonal tails"],
    ["k", "A cursive k"],
    ["q", "A q with a diagonal tail"],
    ["x", "A semi-chancery x"],
    ["y", "A y with a turned tail"],
  ],
}

/** The family names to type in an editor or a terminal. A narrower width is part of the name. */
export const names = {
  openmono: ["OpenMono", ...widths.slice(1).map(([width]) => `OpenMono ${width}`)],
  nerd: ["OpenMono Nerd"],
  kinky: ["OpenMono Kinky", ...widths.slice(1).map(([width]) => `OpenMono Kinky ${width}`)],
}

/** A count as the pages write it: 3,527. */
export const count = (value: number) => value.toLocaleString("en-US")
