/**
 * The page's labels: the words around the copy of pages.ts, faq.ts and install.ts. Section titles, the top bar, the
 * footer, the names the Letters grid reads out, tooltips and the 404 page. English, and the source the translations
 * are made from (src/i18n/source.ts): a label keeps its name here when its wording changes.
 *
 * Names are not here, because no language translates them: OpenMono, OpenCode, GitHub, Discord and the like are
 * written where they are drawn.
 */
export const ui = {
  skip: "Skip to content",
  top: {
    github: "OpenMono on GitHub",
    download: "Download",
    // Beside the Download button: the zip's format and size, in megabytes.
    size: "ZIP, {{zipSize}} MB",
  },
  // The hero's and the Letters preview's lines.
  metric: {
    capHeight: "cap height",
    xHeight: "x-height",
    baseline: "baseline",
    descender: "descender",
  },
  // Each section's title. The sentence under it is in pages.ts.
  title: {
    weights: "Weights",
    widths: "Widths",
    ligatures: "Ligatures",
    alternates: "Alternates",
    letters: "Letters",
    characters: "Characters",
    inUse: "In use",
    try: "Try it",
    install: "Install",
    faq: "FAQ",
  },
  alternates: {
    // The tooltip on the letter's usual shape.
    default: "The default",
  },
  characters: {
    logo: "OpenCode logo",
  },
  inUse: {
    tabs: "Examples",
    type: "Type in the {{name}} example",
  },
  try: {
    weight: "Weight",
    width: "Width",
    sample: "Sample text",
    // Two lines, set by the line break.
    text: "Download OpenMono\nUse it for free",
  },
  copy: {
    copy: "Copy",
    copied: "Copied",
  },
  footer: {
    label: "Footer",
    resources: "Resources",
    community: "Community",
    more: "More open source",
    license: "License",
    language: "Language",
    models: "Models",
    subscriptions: "Subscriptions",
    enterprise: "Enterprise",
    docs: "Docs",
    changelog: "Changelog",
    data: "Data",
    download: "Download",
    press: "Press",
    brand: "Brand",
    releases: "Releases",
    contributing: "Contributing",
    security: "Security",
    legal: "Legal",
    status: "Status",
    rights: "All rights reserved",
    free: "OpenMono is free under the [SIL Open Font License 1.1]({{license}})",
  },
  // The footer's two switches (components/view-controls.tsx), named for a screen reader as opencode.ai names its
  // own, so the translations are its translations.
  theme: {
    label: "Theme and view",
    cycle: "{{theme}} theme. Switch to {{next}}",
    system: "System",
    light: "Light",
    dark: "Dark",
  },
  view: {
    markdown: "View this page as Markdown",
    person: "View this page as a person",
    // The Markdown view's bar: the way back, the button that copies the text, and the note on a page that is not
    // in English (the Markdown is).
    home: "Home",
    copy: "Copy as Markdown",
    english: "This document is available in English only.",
  },
  // The page for an address the site does not have (components/not-found.tsx): what happened, and the link to the
  // page in the reader's language.
  notFound: {
    title: "Page not found",
    home: "Go home",
  },
  // What the Letters grid calls each character: under the preview, and for a screen reader.
  glyph: {
    capital: "Capital {{letter}}",
    small: "Small {{letter}}",
    digit0: "Digit zero",
    digit1: "Digit one",
    digit2: "Digit two",
    digit3: "Digit three",
    digit4: "Digit four",
    digit5: "Digit five",
    digit6: "Digit six",
    digit7: "Digit seven",
    digit8: "Digit eight",
    digit9: "Digit nine",
  },
}

/**
 * The signs of the Letters grid, in its order, each by a name of its own, with its character and what it is called.
 * The last six make the grid's last row full at ten columns (100 cells). All are one cell wide: the ellipsis is two
 * cells in OpenMono, so it would spill out of its cell here.
 */
export const signs = {
  exclamation: ["!", "Exclamation mark"],
  question: ["?", "Question mark"],
  fullStop: [".", "Full stop"],
  comma: [",", "Comma"],
  colon: [":", "Colon"],
  semicolon: [";", "Semicolon"],
  apostrophe: ["'", "Apostrophe"],
  quotation: ['"', "Quotation mark"],
  hyphen: ["-", "Hyphen-minus"],
  lowLine: ["_", "Low line"],
  leftParenthesis: ["(", "Left parenthesis"],
  rightParenthesis: [")", "Right parenthesis"],
  leftSquare: ["[", "Left square bracket"],
  rightSquare: ["]", "Right square bracket"],
  leftCurly: ["{", "Left curly bracket"],
  rightCurly: ["}", "Right curly bracket"],
  solidus: ["/", "Solidus"],
  reverseSolidus: ["\\", "Reverse solidus"],
  at: ["@", "Commercial at"],
  number: ["#", "Number sign"],
  dollar: ["$", "Dollar sign"],
  percent: ["%", "Percent sign"],
  ampersand: ["&", "Ampersand"],
  asterisk: ["*", "Asterisk"],
  plus: ["+", "Plus sign"],
  equals: ["=", "Equals sign"],
  lessThan: ["<", "Less-than sign"],
  greaterThan: [">", "Greater-than sign"],
  verticalLine: ["|", "Vertical line"],
  tilde: ["~", "Tilde"],
  circumflex: ["^", "Circumflex accent"],
  grave: ["`", "Grave accent"],
  euro: ["€", "Euro sign"],
  pound: ["£", "Pound sign"],
  section: ["§", "Section sign"],
  degree: ["°", "Degree sign"],
  plusMinus: ["±", "Plus-minus sign"],
  middleDot: ["·", "Middle dot"],
} satisfies Record<string, [character: string, name: string]>
