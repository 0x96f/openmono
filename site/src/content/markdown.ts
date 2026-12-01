import { faq } from "~/content/faq"
import {
  alternates,
  characters,
  closer,
  count,
  kinky,
  ligatureGroups,
  ligatures,
  logo,
  metrics,
  names,
  nerd,
  plain,
  scripts,
  styles,
  symbols,
  weights,
  widths,
  zipMegabytes,
} from "~/content/facts"
import { features, ghostty, install, iterm, ligaturesOff, terminals, webMore, zed, type Platform } from "~/content/install"
import { pages } from "~/content/pages"
import { markdown } from "~/content/rich"
import { humans, licenses, security } from "~/content/text-files"
import { families } from "~/lib/families"
import { english, label, LOCALES } from "~/lib/language"
import { markdownPath, pageUrl, site } from "~/lib/site"

/**
 * The site for readers that can't see it: the page as Markdown, llms.txt, llms-full.txt, robots.txt and the
 * sitemap, all from the data the page draws (src/content, lib/families.ts, lib/site.ts). script/agents.ts writes
 * them into public/. The site is one page, so the one Markdown file has all three families: OpenMono, then a
 * section each for OpenMono Nerd and OpenMono Kinky.
 */

const markdownUrl = site.origin + markdownPath

// A link to the page goes to its Markdown.
const link = (href: string) => (href.startsWith("/") ? markdownUrl : href)
const rich = (text: string) => markdown(text, link)

/** A code block's text from the page's HTML: the spans that colour it removed. */
const code = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")

const fence = (text: string, lang = "", indent = "") =>
  [`\`\`\`${lang}`, ...text.split("\n"), "```"].map((line) => (indent + line).trimEnd()).join("\n")

const spans = (items: readonly string[]) => items.map((item) => `\`${item}\``).join(" ")

const table = (head: string[], rows: (string | number)[][]) =>
  [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((row) => `| ${row.join(" | ")} |`)].join("\n")

/** A file's style name: `Regular`, `BoldItalic`, `CondensedLight`. */
const styleName = (width: string, weight: string, italic = false) =>
  ((width === "Normal" ? "" : width) + (weight === "Regular" ? "" : weight) + (italic ? "Italic" : "") || "Regular")

/** The page's Markdown. */
export function page() {
  return [
    `# ${families.openmono.name}`,
    `> ${families.openmono.description}`,
    pages.openmono.about.map(rich).join("\n\n"),
    `This is the Markdown of ${pageUrl()}, a site of one page. It covers three families: OpenMono, OpenMono Nerd for terminals and OpenMono Kinky. Each of the last two has a section below.`,
    `## In numbers`,
    counts(pages.openmono.counts),
    ...weightsSection(pages.openmono.sections.weights),
    ...widthsSection(pages.openmono.sections.widths),
    `## Metrics`,
    `1000 units to the em. Cap height ${metrics.capHeight}, x-height ${metrics.xHeight}, baseline 0, descender ${metrics.descender}. At the Normal width, every character is one cell of ${widths[0][2]} units, except the arrows, the ellipsis and some other symbols, which are two cells wide. In OpenMono Nerd, those are one cell wide too.`,
    ...ligaturesSection(pages.openmono.sections.ligatures),
    `## Alternates`,
    `${pages.openmono.sections.alternates} Turn one on with its OpenType feature, for example \`font-feature-settings: "cv01" 1\` in CSS.`,
    table(
      ["Feature", "Letter", "Default", "Alternate"],
      alternates.map(([feature, letter, alternate, usual]) => [`\`${feature}\``, `\`${letter}\``, usual, alternate]),
    ),
    `## Characters`,
    `${pages.openmono.sections.characters} Every style has all of them.`,
    [
      ...scripts.map(([name, sample]) => `- ${name}: ${sample}`),
      ...symbols.map(([name, glyphs]) => `- ${name}: ${glyphs}`),
    ].join("\n"),
    `Also punctuation, currency, letterlike symbols, number forms, and technical and keyboard symbols.`,
    // The last cell of the page's grid of symbols, since 1.001.
    `\`U+${logo.codePointAt(0)?.toString(16).toUpperCase()}\` draws the OpenCode logo: a mark in one colour, the text's, one cell wide and as tall as a capital.`,
    ...nerdSection(),
    ...kinkySection(),
    ...download(),
    ...installation(),
    ...familyNames(),
    ...license(),
    ...credits(),
    `## FAQ`,
    ...faq.openmono.flatMap(([question, answer]) => [`### ${question}`, rich(answer)]),
  ].join("\n\n")
}

// The page's labels are lower case, after their numbers; here each starts its line.
const counts = (items: [string, string][]) =>
  items.map(([term, value]) => `- ${term.charAt(0).toUpperCase()}${term.slice(1)}: ${value}`).join("\n")

const weightsSection = (sentence: string) => [
  `## Weights`,
  sentence,
  table(["Weight", "CSS `font-weight`"], weights.map(([name, value]) => [name, `\`${value}\``])),
]

const widthsSection = (sentence: string) => [
  `## Widths`,
  sentence,
  table(
    ["Width", "CSS `font-stretch`", "Cell (units of 1000)", "Family name in an editor or a terminal"],
    widths.map(([name, stretch, cell], index) => [name, `\`${stretch}\``, cell, `\`${names.openmono[index]}\``]),
  ),
  `## Italic`,
  `Every weight and width has an italic, drawn on its own. Its angle is ${metrics.italicAngle}. On the web, it is \`font-style: italic\`.`,
  `## Styles`,
  `${styles} styles: ${weights.length} weights × ${widths.length} widths × upright and italic. Each style is one file, drawn on its own: there is no variable font.`,
]

const ligaturesSection = (sentence: string) => [
  `## Ligatures`,
  `${sentence} They are in the \`calt\` feature, so most editors and browsers show them without a setting. A ligature takes the same number of cells as the characters you type, so columns line up.`,
  `The ${ligatures.length}, as typed:`,
  ligatureGroups.map(([name, items]) => `- ${name} (${items.length}): ${spans(items)}`).join("\n"),
  `The strict \`===\`, \`!==\` and \`!===\` have three lines, so they never look like \`==\` and \`!=\`. These stay plain, so code reads as typed: ${spans(plain)}. The same feature draws some pairs of punctuation closer together, such as ${spans(closer)}.`,
]

/** OpenMono Nerd: what it is, its counts, the icons, the terminal and its four styles. */
const nerdSection = () => [
  `## OpenMono Nerd`,
  `${pages.nerd.lead} OpenMono Nerd is OpenMono with the [Nerd Fonts](https://www.nerdfonts.com) icons. Prompts, git tools, file lists and status bars draw with these icons. Its family name is \`OpenMono Nerd\`.`,
  counts(pages.nerd.counts),
  `### Icons`,
  pages.nerd.sections.icons,
  `The ${nerd.sets.length} sets: ${nerd.sets.join(", ")}. Each set has its own license: \`NERD-FONTS.md\` in the download lists them, and the \`licenses\` folder next to it has each license's text.`,
  `### In the terminal`,
  `${pages.nerd.sections.terminal} Only the three long arrows \`⟵\` \`⟶\` \`⟷\` are left out, because they can't be one cell wide.`,
  `Some font pickers list only fonts in which every character has the same width. They list OpenMono Nerd. They can leave out OpenMono and OpenMono Kinky, because those draw some symbols two cells wide.`,
  `OpenMono Nerd also has the symbols that OpenCode's terminal interface draws: status marks such as \`✓\`, \`✗\` and \`⚠\`, tool icons, and the block graphics of its spinner.`,
  `The setting for each terminal is under Install, Terminal.`,
  `### Styles of OpenMono Nerd`,
  pages.nerd.sections.styles,
  table(
    ["Style", "CSS", "File"],
    nerd.styles.map((style) => [
      style,
      `\`font-weight: ${style.startsWith("Bold") ? 700 : 400}; font-style: ${style.endsWith("Italic") ? "italic" : "normal"}\``,
      `\`OpenMonoNerd-${style.replace(" ", "")}.ttf\``,
    ]),
  ),
  `It has no other weights or widths. Each style has ${count(characters.nerd)} characters: OpenMono's, without the three long arrows, with the icons and the terminal symbols. The ${ligatures.length} ligatures and the four optional letters (${spans(alternates.map(([feature]) => feature))}) are OpenMono's.`,
]

/** OpenMono Kinky: what it is, its counts and the eleven letters. */
const kinkySection = () => [
  `## OpenMono Kinky`,
  `${pages.kinky.lead} OpenMono Kinky is OpenMono with eleven letters in alternate shapes as their defaults. It is a separate family with its own name, \`OpenMono Kinky\`, so it installs next to OpenMono.`,
  counts(pages.kinky.counts),
  `### Eleven letters`,
  `The letters that change: ${spans(kinky.letters)}. ${pages.kinky.sections.letters.split(". ")[0]}.`,
  kinky.shapes.map(([letters, shape]) => `- \`${letters}\`: ${shape}`).join("\n"),
  `Everything else is OpenMono's: the ${styles} styles, the weights, the widths and their cells, the ${ligatures.length} ligatures and the ${count(characters.openmono)} characters. OpenMono Kinky has no ${spans(alternates.map(([feature]) => feature))} features, because those four letters are among its defaults.`,
  `Its files are named \`OpenMonoKinky-<Style>.ttf\` (or \`.woff2\`), with the same \`<Style>\` names as OpenMono's. Its narrower widths are in the family name: ${spans(names.kinky.slice(1))}.`,
]

const download = () => [
  `## Download`,
  `The site's Download button gets \`OpenMonoAll-<version>.zip\` (ZIP, ${zipMegabytes} MB), an asset of the latest release: ${site.release}. The zip has all three families.`,
  [
    `- \`OpenMonoAll-<version>.zip\` unzips to three folders: \`OpenMono-<version>\`, \`OpenMonoNerd-<version>\` and \`OpenMonoKinky-<version>\`.`,
    `- Each folder has \`ttf/\` (for the desktop), \`woff2/\` (for the web) and \`OFL.txt\`. The OpenMono Nerd folder also has \`NERD-FONTS.md\` and \`licenses/\`.`,
    `- Each family is also a zip of its own in the same release: \`OpenMono-<version>.zip\`, \`OpenMonoNerd-<version>.zip\` and \`OpenMonoKinky-<version>.zip\`.`,
    `- OpenMono's files are named \`OpenMono-<Style>.ttf\` (or \`.woff2\`), ${styles} in each format. \`<Style>\` is the width, then the weight, then \`Italic\`, with \`Regular\` and the Normal width left out: ${spans(
      [
        styleName("Normal", "Regular"),
        styleName("Normal", "Regular", true),
        styleName("Normal", "Bold"),
        styleName("Normal", "Bold", true),
        styleName("Condensed", "Regular"),
        styleName("Condensed", "Light", true),
        styleName("UltraCondensed", "Black"),
      ].map((style) => `OpenMono-${style}.ttf`),
    )}.`,
    `- OpenMono Kinky's files have the same names after \`OpenMonoKinky-\`, ${styles} in each format.`,
    `- OpenMono Nerd's files: ${spans(nerd.styles.map((style) => `OpenMonoNerd-${style.replace(" ", "")}.ttf`))}.`,
  ].join("\n"),
  `\`<Style>\` for each upright style:`,
  table(
    ["Weight", ...widths.map(([width]) => width)],
    weights.map(([weight]) => [weight, ...widths.map(([width]) => `\`${styleName(width, weight)}\``)]),
  ),
]

const steps = (platform: Platform) =>
  platform.steps
    .map((step, index) => {
      // One step alone is a paragraph; alternatives are a list; steps in order are numbered.
      const mark = platform.steps.length === 1 ? "" : platform.choices ? "- " : `${index + 1}. `
      const terminal = terminals.find(([name]) => name === step.text)
      const text = `${mark}${rich(step.text)}${terminal ? `, in \`${terminal[2]}\`:` : ""}`
      return step.code ? `${text}\n\n${fence(code(step.code), step.lang ?? terminal?.[3], " ".repeat(mark.length))}` : text
    })
    .join(platform.steps.some((step) => step.code) ? "\n\n" : "\n")

const everyTerminal: Platform = {
  name: "Terminal",
  choices: true,
  steps: [...terminals.map(([name, setting]) => ({ text: name, code: setting })), { text: iterm }, { text: ligaturesOff }],
}

const installation = () => [
  `## Install`,
  `Download the zip and unzip it. Use the files in \`ttf/\` on the desktop and the files in \`woff2/\` on the web. The steps are the same for each family, from its own folder: on Linux, the folder for OpenMono Nerd is \`~/.local/share/fonts/OpenMonoNerd\` and for OpenMono Kinky \`~/.local/share/fonts/OpenMonoKinky\`.`,
  ...install.openmono.flatMap((platform) => [
    `### ${platform.name}`,
    steps(platform),
    ...(platform.name === "Web"
      ? [
          `Add a rule for each other file in the same way, then name the family. The italic:`,
          fence(webMore("OpenMono", "OpenMono"), "css"),
          `For a narrower width, set \`font-stretch\` in the rule and in your CSS: ${widths.map(([width, stretch]) => `\`${stretch}\` for ${width}`).join(", ")}.`,
          `Ligatures are on by default. To turn them off, or to turn on alternates, use \`font-feature-settings\`:`,
          fence(features(true), "css"),
          `For OpenMono Kinky, the family is \`"OpenMono Kinky"\` and the files are \`OpenMonoKinky-<Style>.woff2\`. For OpenMono Nerd, the family is \`"OpenMono Nerd"\` and the files are \`OpenMonoNerd-<Style>.woff2\`.`,
        ]
      : []),
    ...(platform.name === "Editor"
      ? [
          `To choose the features in VS Code, list them. Keep \`'calt'\` for ligatures:`,
          fence(`"editor.fontLigatures": "'calt', 'cv01', 'cv04'"`, "jsonc"),
          `In Zed, in \`settings.json\`:`,
          fence(zed("OpenMono", true), "jsonc"),
          `For OpenMono Kinky, the name is \`OpenMono Kinky\`, and it has no \`cv01\` to \`cv04\`.`,
        ]
      : []),
    ...(platform.name === "Terminal"
      ? [
          `In OpenMono and OpenMono Kinky, the arrows and some other symbols are two cells wide, which suits an editor. The setting in each terminal:`,
          steps(everyTerminal),
          `To turn on an alternate in Ghostty, add a \`font-feature\` line for it:`,
          fence(ghostty),
        ]
      : []),
  ]),
]

const familyNames = () => [
  `## Family names`,
  `The name to type in an editor's or a terminal's font setting, after the fonts are installed:`,
  [
    `- \`OpenMono\`: OpenMono. A narrower width is part of the name: ${spans(names.openmono.slice(1))}.`,
    `- \`OpenMono Nerd\`: OpenMono Nerd, for terminals.`,
    `- \`OpenMono Kinky\`: OpenMono Kinky. Its narrower widths: ${spans(names.kinky.slice(1))}.`,
  ].join("\n"),
  `On the web, the name is the one in your \`@font-face\` rules, and the width is \`font-stretch\`.`,
]

const license = () => [
  `## License`,
  `OpenMono, OpenMono Nerd and OpenMono Kinky are free under the [SIL Open Font License 1.1](${site.license}).`,
  [
    `- Allowed: use them for anything, personal, open source or commercial. Set one as your editor or terminal font, ship it in an app, serve it on a website, use it in print and graphics.`,
    `- Allowed: bundle them with apps, sites and documents, change them, and share your changes under the same license.`,
    `- The one limit: you cannot sell the fonts on their own.`,
    `- The icons in OpenMono Nerd come from the sets that Nerd Fonts collects, each under its own license.`,
  ].join("\n"),
  `Copyright (c) 2026, Anomaly. \`OFL.txt\` has the full copyright notices and the license text.`,
]

const credits = () => [
  `## Credits`,
  [
    `- [Iosevka](https://github.com/be5invis/Iosevka) by Belleve Invis: OpenMono is a custom build of it, and its letters are Iosevka's own shapes.`,
    `- [Nerd Fonts](https://www.nerdfonts.com) by Ryan L McIntyre: the patcher and the icon collection in OpenMono Nerd.`,
    `- [Anomaly](https://anoma.ly), the team behind [OpenCode](https://opencode.ai), made OpenMono, OpenMono Nerd and OpenMono Kinky.`,
    `- Punch, Anomaly's type editor for monospace fonts, builds them.`,
  ].join("\n"),
]

/** The index, in the llms.txt format: one H1, a summary, then lists of links. */
export const llms = () =>
  [
    `# OpenMono`,
    `> ${families.openmono.description}`,
    `OpenMono is three font families by Anomaly, built on Iosevka and free under the SIL Open Font License 1.1: OpenMono, OpenMono Nerd for terminals and OpenMono Kinky. The site, ${pageUrl()}, is one page in ${LOCALES.length} languages. Its Markdown below, in English, has all three families: the facts, the install steps with their commands, the settings for editors and terminals, the download, the license and the FAQ. ${site.origin}/llms-full.txt has the same text.`,
    `## Pages`,
    `- [OpenMono](${markdownUrl}): The three families: OpenMono's ${styles} styles, weights, widths, ${ligatures.length} ligatures, alternates and characters; OpenMono Nerd's ${count(nerd.icons)} icons, ${nerd.styles.length} styles and terminal settings; OpenMono Kinky's eleven letters; every install step, the download, the license and the FAQ.`,
    `## Languages`,
    LOCALES.map((locale) => `- [${label(locale)}](${pageUrl(locale)}): The page in ${english(locale)}.`).join("\n"),
    `## Optional`,
    [
      `- [GitHub repository](${site.repo}): The font files, the README, the design notes in FONTLOG.md and the specimen.`,
      `- [Latest release](${site.release}): The download. \`OpenMonoAll-<version>.zip\` has all three families, as TTF and WOFF2.`,
      `- [License](${site.license}): The SIL Open Font License 1.1 and the copyright notices.`,
      `- [humans.txt](${site.origin}/humans.txt): Who made OpenMono and what it is built on, as plain text.`,
    ].join("\n"),
  ].join("\n\n") + "\n"

/** The whole site's text in one file: the one page. */
export const llmsFull = () => page() + "\n"

export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n`

export const sitemap = () =>
  [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...LOCALES.map((locale) => `  <url><loc>${pageUrl(locale)}</loc></url>`),
    `</urlset>`,
  ].join("\n") + "\n"

/** Every file script/agents.ts writes, by its path under public/. */
export const files = (): Record<string, string> => ({
  [markdownPath.slice(1)]: page() + "\n",
  "llms.txt": llms(),
  "llms-full.txt": llmsFull(),
  "robots.txt": robots(),
  "sitemap.xml": sitemap(),
  "humans.txt": humans(),
  ".well-known/security.txt": security(),
  "licenses.txt": licenses(),
})
