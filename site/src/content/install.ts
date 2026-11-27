import type { Family } from "~/lib/families"

/**
 * How to install and set each family: the page's Install rows (components/install.tsx) and the same steps in its
 * Markdown (script/agents.ts). The site is one page, so only `openmono` is drawn; `nerd` and `kinky` are the rows of
 * the two pages that are removed for now, kept for when they come back. A step's `text` is in the Markdown subset of
 * rich.ts. Its `code` is HTML, with the strings and keywords in spans for the page's colours; `lang` is the Markdown
 * fence's language.
 *
 * `platforms` is the source: each platform and each step by a name that stays the same when the wording changes
 * (the translations are kept by it, src/i18n/source.ts). `install` is the same rows as lists, in their order.
 */
export type Step = { text: string; code?: string; lang?: string }
// `choices` lists alternatives (one terminal or another) rather than steps in order.
export type Platform = { name: string; steps: Step[]; choices?: boolean }
type Source = { name: string; steps: Record<string, Step>; choices?: boolean }

const string = (text: string) => `<span class="s">"${text}"</span>`

/** The steps for macOS, Windows and Linux, the same for each family but its folder. */
const desktop = (folder: string) => ({
  macos: {
    name: "macOS",
    steps: {
      open: { text: "Open the `ttf` folder." },
      select: { text: "Select all the files, then open them in Font Book." },
      install: { text: "Click **Install**. Or copy the files from the Terminal:", code: "cp ttf/*.ttf ~/Library/Fonts/", lang: "sh" },
    },
  },
  windows: {
    name: "Windows",
    steps: {
      open: { text: "Open the `ttf` folder." },
      select: { text: "Select all the files." },
      install: { text: "Right-click the files, then click **Install** (or **Install for all users**)." },
    },
  },
  linux: {
    name: "Linux",
    steps: {
      copy: {
        text: "Copy the files to your fonts folder, then refresh the font cache.",
        code: `mkdir -p ~/.local/share/fonts/${folder}\ncp ttf/*.ttf ~/.local/share/fonts/${folder}/\nfc-cache -f`,
        lang: "sh",
      },
    },
  },
})

/** The web: one @font-face rule for each WOFF2 file. */
const web = (family: string, file: string) => ({
  name: "Web",
  steps: {
    copy: { text: "Copy the files in `woff2` that you need to your site." },
    rule: {
      text: "Add one `@font-face` rule for each file, with its weight, width and style.",
      code: `@font-face {
  font-family: ${string(family)};
  src: url(${string(`/fonts/${file}-Regular.woff2`)}) format(${string("woff2")});
  font-weight: 400;
  font-stretch: 100%;
  font-style: normal;
  font-display: swap;
}`,
      lang: "css",
    },
  },
})

/** VS Code, with the ligatures turned on. */
const editor = (family: string) => ({
  name: "Editor",
  steps: {
    vscode: {
      text: "In VS Code, open `settings.json`. Ligatures are off in VS Code until you turn them on.",
      code: `{
  ${string("editor.fontFamily")}: ${string(family)},
  ${string("editor.fontLigatures")}: <span class="k">true</span>
}`,
      lang: "jsonc",
    },
  },
})

/** The terminals' settings for OpenMono Nerd: the name and the setting, then where it goes and its language (for the Markdown pages). */
export const terminals = [
  ["Ghostty", "font-family = OpenMono Nerd", "~/.config/ghostty/config", ""],
  ["WezTerm", `config.font = wezterm.font(${string("OpenMono Nerd")})`, "~/.wezterm.lua", "lua"],
  ["kitty", "font_family OpenMono Nerd", "~/.config/kitty/kitty.conf", "conf"],
  ["Alacritty", `[font.normal]\nfamily = ${string("OpenMono Nerd")}`, "~/.config/alacritty/alacritty.toml", "toml"],
  ["VS Code's terminal", `${string("terminal.integrated.fontFamily")}: ${string("OpenMono Nerd")}`, "settings.json", "jsonc"],
] as const

export const iterm = "iTerm2: Settings › Profiles › Text › Font."

export const ligaturesOff =
  'To turn the ligatures off, use `font-feature = -calt` in Ghostty, `disable_ligatures always` in kitty, or `harfbuzz_features = { "calt=0" }` in WezTerm.'

/** The source, by family, then by platform and step. */
export const platforms = {
  openmono: {
    ...desktop("OpenMono"),
    web: web("OpenMono", "OpenMono"),
    editor: editor("OpenMono"),
    terminal: {
      name: "Terminal",
      steps: {
        nerd: {
          text: `Use OpenMono Nerd. Every character in it is one cell wide, and it has the icons that prompts and
          status bars draw. In Ghostty:`,
          code: terminals[0][1],
        },
      },
    },
  },
  nerd: {
    ...desktop("OpenMonoNerd"),
    terminal: {
      name: "Terminal",
      choices: true,
      steps: {
        ...Object.fromEntries(terminals.map(([name, code]) => [name, { text: name, code }])),
        iterm: { text: iterm },
        ligatures: { text: ligaturesOff },
      },
    },
  },
  kinky: { ...desktop("OpenMonoKinky"), web: web("OpenMono Kinky", "OpenMonoKinky"), editor: editor("OpenMono Kinky") },
} satisfies Record<Family, Record<string, Source>>

const list = (rows: Record<string, Source>): Platform[] => Object.values(rows).map((row) => ({ ...row, steps: Object.values(row.steps) }))

/** The rows as lists, in their order. */
export const install: Record<Family, Platform[]> = {
  openmono: list(platforms.openmono),
  nerd: list(platforms.nerd),
  kinky: list(platforms.kinky),
}

// Settings the pages don't show, for the Markdown pages: from the README.

/** `font-feature-settings` on the web. OpenMono Kinky has no cv01 to cv04: those letters are its defaults. */
export const features = (alternates: boolean) =>
  `/* No ligatures */
code, pre { font-feature-settings: "calt" 0; }` +
  (alternates
    ? `

/* Ligatures, a zero with a tall slash and a double-storey g */
code, pre { font-feature-settings: "calt" 1, "cv01" 1, "cv04" 1; }`
    : "")

/** The italic's rule and the family in use, after the page's own @font-face rule. */
export const webMore = (family: string, file: string) => `@font-face {
  font-family: "${family}";
  src: url("/fonts/${file}-Italic.woff2") format("woff2");
  font-weight: 400;
  font-stretch: 100%;
  font-style: italic;
  font-display: swap;
}

code, pre {
  font-family: "${family}", ui-monospace, monospace;
}`

export const vscode = (family: string, alternates: boolean) => `{
  "editor.fontFamily": "${family}",
  // VS Code turns ligatures off by default. true turns them on.
  "editor.fontLigatures": true,${
    alternates
      ? `
  // Or list the features. Keep 'calt' for ligatures.
  // "editor.fontLigatures": "'calt', 'cv01', 'cv04'",`
      : ""
  }
  "terminal.integrated.fontFamily": "OpenMono Nerd"
}`

export const zed = (family: string, alternates: boolean) => `{
  "buffer_font_family": "${family}",
  "buffer_font_features": { "calt": true${alternates ? `, "cv01": true, "cv04": true` : ""} },
  "terminal": { "font_family": "OpenMono Nerd" }
}`

export const ghostty = `font-family = OpenMono Nerd
font-feature = cv01
font-feature = cv04
# No ligatures:
# font-feature = -calt`
