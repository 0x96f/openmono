/**
 * The screens in "In use" (examples.tsx): terminal screens drawn in text on a grid of cells, 24 rows of a layout's
 * columns (`layouts`). A span of
 * colour is written 〔key text〕 and can nest; the keys are the classes in app.css (`.screen .t-<key>`), coloured by
 * the screen's scheme, and a key with a background fills whole cells. In OpenMono and Kinky the arrows, the ellipsis
 * and the shapes (● ▲ ▣ …) take two cells, so the lines count them twice; in Nerd every character takes one.
 * script/fonts.py keeps the Nerd icons written here as \u{…} escapes.
 *
 * A screen with an `input` can be typed into: its line `input.line` is drawn from `before`, then the typed text (in
 * the `bg` span, `width` cells wide, after `lead` when given), then `after`.
 *
 * The screens' words are in src/content/screens.ts, and each language has its own (`t`): what a person wrote, the
 * labels a program would translate, the answers to Enter. Each has a slot there, the most cells it may take, so
 * every row stays on its columns in any language. The screens of the Nerd page (the prompt, its git) are not on the
 * page now and stay in English.
 */

import { characters, count } from "~/content/facts"
import type { Translate } from "~/i18n"

export type Cells = "mono" | "nerd"

/**
 * What a screen prints when the visitor presses Enter, in its own voice: given what they typed and the font's name
 * (OpenMono, OpenMono Nerd or OpenMono Kinky), the rows to show. 〔link …〕 in them is the download.
 */
export type Reply = (typed: string, font: string) => string[]

export type Input = {
  line: number
  kind: "shell" | "psql" | "opencode" | "editor"
  /** Rows after the echoed line (a shell or psql), the assistant's turn (OpenCode), the command line (the editor). */
  reply: Reply
  before: string
  lead?: string
  value?: string
  bg?: string
  width?: number
  after?: string
}

/** A screen; `cols` is its width in cells, its layout's columns. */
export type Screen = {
  name: string
  scheme: string
  label: string
  cells: Cells
  cols?: number
  lines: string[]
  input?: Input
  /**
   * On a screen typed over directly, the row Enter rewrites and what it shows. With `below`, the answer is a new
   * last row instead: the footer moves up over two empty rows, and an empty row parts the two.
   */
  enter?: { line: number; reply: Reply; below?: true }
  /** The mark in motion (motion.tsx) instead of lines. */
  motion?: true
  /** In a layout with the phone's content: the mark's short hints. */
  small?: boolean
  /**
   * Rows with a column placed from the right in each language (the Git log's author and time): they end where the
   * language's own words do, so the check holds them to the screen's width and to one column, not to the English.
   */
  fromRight?: true
}

/**
 * The layouts every screen comes in, widest first: the columns, and whether the content is the phone's (shorter
 * strings, fewer columns of a table). The page shows the widest whose cells are 8px or more (app.css), so the text
 * is never under about 13px, and a cell is at most 12px (20px text).
 *
 * - wide: 112 cells and the 2-cell margins fill the 1392px pane at 1440 with 12px cells.
 * - medium: 88 cells, for a pane from 736px.
 * - narrow: the phone's content on 60 cells, for a pane from 496px.
 * - compact: 40 cells and a cell of margin, about 8px cells in a phone's 350px pane.
 *
 * The words are the same in the two layouts of a kind: a wider one has more empty cells in the screen's own styling
 * (longer rules and box edges, wider bars and backgrounds), and what a command prints stays at the left.
 */
export const layouts = {
  wide: { w: 112, small: false },
  medium: { w: 88, small: false },
  narrow: { w: 60, small: true },
  compact: { w: 40, small: true },
} as const

export type LayoutName = keyof typeof layouts
export const layoutNames = Object.keys(layouts) as LayoutName[]

export const cols: number = layouts.wide.w
export const rows = 24

export type Node = string | { key: string; children: Node[] }

export function parse(line: string) {
  const root: Node[] = []
  const stack = [root]
  const at = () => stack[stack.length - 1] ?? root
  let last = 0
  for (const match of line.matchAll(/〔([\w-]+) |〕/g)) {
    at().push(line.slice(last, match.index))
    last = match.index + match[0].length
    if (match[0] === "〕") {
      stack.pop()
      continue
    }
    const node = { key: match[1] ?? "", children: [] }
    at().push(node)
    stack.push(node.children)
  }
  at().push(line.slice(last))
  return root.filter((node) => node !== "")
}

export const plain = (line: string) => line.replace(/〔[\w-]+ |〕/g, "")

/** The cells a line takes: two for the arrows, the ellipsis and the shapes in OpenMono, one for all in Nerd. */
export const width = (line: string, cells: Cells) =>
  [...plain(line)].reduce((sum, char) => sum + (cells === "mono" && double.test(char) ? 2 : 1), 0)

const double = /[\u2190-\u21ff\u2026\u22ef\u23fa\u25a0-\u25ff]/

/** A line padded with spaces to `n` cells. */
export const fit = (line: string, n: number, cells: Cells = "mono") =>
  line + " ".repeat(Math.max(0, n - width(line, cells)))

/** A label and a value on one row, the value ending at cell `n`, dot leaders between. */
const leader = (label: string, value: string, n = cols, cells: Cells = "mono") =>
  `${label} 〔l ${"·".repeat(Math.max(1, n - width(label, cells) - width(value, cells) - 2))}〕 ${value}`

/** Lines between a box's sides, each padded to the box's inside. */
const sides = (lines: string[], inside: number, cells: Cells = "mono") =>
  lines.map((line) => `〔d │〕${fit(line, inside, cells)}〔d │〕`)

/** A box's top edge with its title, and its bottom edge, `n` cells wide. */
const top = (title: string, n: number, cells: Cells = "mono") =>
  `〔d ╭─〕 〔a ${title}〕 〔d ${"─".repeat(n - 5 - width(title, cells))}╮〕`
const bottom = (n: number) => `〔d ╰${"─".repeat(n - 2)}╯〕`

/** Two boxes side by side. */
const zip = (a: string[], b: string[]) => a.map((line, index) => line + (b[index] ?? ""))

/** The lines, then blank rows, then `last` on the bottom rows of the screen. */
const full = (lines: string[], last: string[]) => [
  ...lines,
  ...Array<string>(Math.max(0, rows - lines.length - last.length)).fill(""),
  ...last,
]

/** Key hints: each key in one inverted run of cells, a cell, its label, then two cells before the next. */
const keys = (hints: [string, string][]) => hints.map(([key, label]) => `〔key ${key}〕 ${label}`).join("  ")

type Layout = { w: number; small: boolean }

const files = (cells: Cells, L: Layout, t: Translate): Screen => {
  const nerd = cells === "nerd"
  const mono = L.small
    ? [
        "〔d ~/openmono〕 〔s ❯〕 tree -h fonts",
        "〔d [ 31M]〕  〔s fonts〕",
        "├── 〔d [ 14M]〕  〔s OpenMono〕",
        "│   ├── 〔d [9.8M]〕  〔s ttf〕",
        "│   │   ├── 〔d [612K]〕  OpenMono-Bold.ttf",
        "│   │   └── 〔d [608K]〕  OpenMono-Thin.ttf",
        "│   ├── 〔d [4.1M]〕  〔s woff2〕",
        "│   └── 〔d [4.4K]〕  OFL.txt",
        "├── 〔d [ 13M]〕  〔s OpenMonoKinky〕",
        "│   └── 〔d [9.9M]〕  〔s ttf〕",
        "└── 〔d [4.0M]〕  〔s OpenMonoNerd〕",
        "    └── 〔d [3.1M]〕  〔s ttf〕",
        "",
        "〔d 9 directories, 186 files〕",
        "",
      ]
    : [
        "〔d ~/openmono〕 〔s ❯〕 tree -h --dirsfirst fonts",
        "〔d [ 31M]〕  〔s fonts〕",
        "├── 〔d [ 14M]〕  〔s OpenMono〕",
        "│   ├── 〔d [9.8M]〕  〔s ttf〕",
        "│   │   ├── 〔d [612K]〕  OpenMono-Regular.ttf",
        "│   │   ├── 〔d [618K]〕  OpenMono-Bold.ttf",
        "│   │   ├── 〔d [608K]〕  OpenMono-Italic.ttf",
        "│   │   └── 〔d [622K]〕  OpenMono-ExtraCondensedBlackItalic.ttf",
        "│   ├── 〔d [4.1M]〕  〔s woff2〕",
        "│   │   ├── 〔d [208K]〕  OpenMono-Regular.woff2",
        "│   │   └── 〔d [211K]〕  OpenMono-ExtraCondensedBlackItalic.woff2",
        "│   ├── 〔d [2.9K]〕  FONTLOG.md",
        "│   └── 〔d [4.4K]〕  OFL.txt",
        "├── 〔d [ 13M]〕  〔s OpenMonoKinky〕",
        "│   ├── 〔d [9.9M]〕  〔s ttf〕",
        "│   └── 〔d [4.2M]〕  〔s woff2〕",
        "└── 〔d [4.0M]〕  〔s OpenMonoNerd〕",
        "    └── 〔d [3.1M]〕  〔s ttf〕",
        "",
        "〔d 9 directories, 186 files〕",
        "",
      ]
  const icons = L.small
    ? [
        "〔d ~/openmono〕 〔s ❯〕 eza -T --icons fonts",
        "〔s \u{f07c} fonts〕",
        "├── 〔s \u{f07c} OpenMono〕",
        "│   ├── 〔s \u{f07b} ttf〕",
        "│   │   ├── \u{f031} OpenMono-Bold.ttf",
        "│   │   └── \u{f031} OpenMono-Thin.ttf",
        "│   ├── 〔s \u{f07b} woff2〕",
        "│   └── \u{f15c} OFL.txt",
        "├── 〔s \u{f07c} OpenMonoKinky〕",
        "│   └── 〔s \u{f07b} ttf〕",
        "├── 〔s \u{f07c} OpenMonoNerd〕",
        "│   └── 〔s \u{f07b} ttf〕",
        "└── \u{e628} build.ts",
        "",
        "〔d 9 directories, 186 files〕",
        "",
      ]
    : [
        "〔d ~/openmono〕 〔s ❯〕 eza -lT --icons --git fonts",
        "〔d drwxr-xr-x     - david 27 Nov 11:46  -- 〕〔s \u{f07c} fonts〕",
        "〔d drwxr-xr-x     - david 27 Nov 11:46  -- 〕├── 〔s \u{f07c} OpenMono〕",
        "〔d .rw-r--r--  2.9k david 26 Nov 18:02  〕〔y -M〕 │   ├── \u{f48a} FONTLOG.md",
        "〔d .rw-r--r--  4.4k david  2 Oct 09:15  -- 〕│   ├── \u{f15c} OFL.txt",
        "〔d drwxr-xr-x     - david 27 Nov 11:46  -- 〕│   ├── 〔s \u{f07b} ttf〕",
        "〔d .rw-r--r--  612k david 27 Nov 11:41  〕〔y -M〕 │   │   ├── \u{f031} OpenMono-Regular.ttf",
        "〔d .rw-r--r--  618k david 27 Nov 11:41  〕〔y -M〕 │   │   ├── \u{f031} OpenMono-Bold.ttf",
        "〔d .rw-r--r--  608k david 27 Nov 11:41  -- 〕│   │   └── \u{f031} OpenMono-Italic.ttf",
        "〔d drwxr-xr-x     - david 27 Nov 11:46  -- 〕│   └── 〔s \u{f07b} woff2〕",
        "〔d drwxr-xr-x     - david 27 Nov 11:46  -- 〕├── 〔s \u{f07c} OpenMonoKinky〕",
        "〔d drwxr-xr-x     - david 27 Nov 11:44  -- 〕│   └── 〔s \u{f07b} ttf〕",
        "〔d drwxr-xr-x     - david 27 Nov 11:45  -- 〕├── 〔s \u{f07c} OpenMonoNerd〕",
        "〔d drwxr-xr-x     - david 27 Nov 11:45  -- 〕│   └── 〔s \u{f07b} ttf〕",
        "〔d .rw-r--r--   312 david 20 Nov 14:20  -- 〕├── \u{e702} .gitignore",
        "〔d .rw-r--r--  1.8k david 27 Nov 10:58  〕〔g N-〕 └── \u{e628} build.ts",
        "",
        "〔d 9 directories, 186 files〕",
        "",
      ]
  const lines = nerd ? icons : mono
  return {
    name: t("screen.files.name"),
    scheme: "amber",
    label: t("screen.files.label"),
    cells,
    cols: L.w,
    lines: [...lines, ""],
    input: {
      line: lines.length,
      kind: "shell",
      before: "〔d ~/openmono〕 〔s ❯〕 ",
      // As tree would list it: a downloads folder with the font in it.
      reply: (_, font) =>
        nerd
          ? [
              "〔s \u{f07c} downloads〕",
              L.small
                ? `└── \u{f1c6} 〔link OpenMonoAll.zip〕 〔d \u{f019} free〕`
                : `└── \u{f1c6} 〔link OpenMonoAll.zip〕  〔d \u{f019} ${font}, all three families, yours to use〕`,
              "",
            ]
          : [
              "〔s downloads〕",
              L.small
                ? "└── 〔d [ 31M]〕  〔link OpenMonoAll.zip〕"
                : `└── 〔d [ 31M]〕  〔link OpenMonoAll.zip〕  〔d ← ${t("screen.files.other", { font })}〕`,
              "",
            ],
    },
  }
}

/**
 * OpenCode's session view, cell for cell (packages/tui: routes/session, component/prompt), in its default dark theme
 * with the new designs: the session's 2-cell margins, the user message's ┃ in the agent's colour on the raised
 * background with a cell of padding above and below, the edit as a block on the raised background with its unified
 * diff (gutter: 1 cell, the line number, the sign, 1 cell), the answer and the agent, model and time indented 3, the
 * prompt's ┃ box with its agent and model line and its ╹▀ bottom edge, then the directory and the context in use.
 */
const opencode = (cells: Cells, L: Layout, t: Translate): Screen => {
  const w = L.w
  const user = (text: string) => `  〔raised 〔b ┃〕  ${fit(text, w - 7, cells)}〕`
  const block = (inside: string) => `  〔raised 〔gap ┃〕${fit(inside, w - 5, cells)}〕`
  const diff = (gutter: string, sign: string, code: string, kind: "ctx" | "add" | "del") =>
    `  〔raised 〔gap ┃〕   ${
      kind === "ctx"
        ? `〔ln  ${gutter}〕   ${fit(code, w - 17, cells)}`
        : `〔${kind}g 〔ln  ${gutter}〕 〔s${kind[0]} ${sign}〕 〕〔${kind} ${fit(code, w - 17, cells)}〕`
    }   〕`
  const prompt = (inside: string) => `  〔b ┃〕〔prompt ${fit(inside, w - 5, cells)}〕`
  const status = "〔d 24.2K (12%) · $0.18〕"
  const lines = [
    "",
    user(""),
    user(t(L.small ? "screen.opencode.askShort" : "screen.opencode.ask")),
    user(""),
    "",
    block(""),
    block("  〔d ← Edit src/status.tsx〕"),
    block(""),
    L.small
      ? diff("12", " ", "〔p const〕 〔r p〕 〔c =〕 〔r used〕 〔c /〕 〔r max〕", "ctx")
      : diff("12", " ", "〔p const〕 〔r used〕 〔c =〕 〔r tokens〕 〔c /〕 〔r limit〕", "ctx"),
    L.small
      ? diff("13", "-", "〔p return〕 〔g `${〕〔r p〕〔g }`〕", "del")
      : diff("13", "-", "〔p return〕 〔g `${〕〔r used〕〔g } of ${〕〔r limit〕〔g }`〕", "del"),
    L.small
      ? diff("13", "+", "〔p return〕 〔g `${〕〔a pct〕(〔r p〕)〔g }%`〕", "add")
      : diff("13", "+", "〔p return〕 〔g `${〕〔y Math〕.〔a round〕(〔r used〕 〔c *〕 〔o 100〕)〔g }% of ${〕〔r label〕(〔r limit〕)〔g }`〕", "add"),
    block(""),
    "",
    `     〔md ${t(L.small ? "screen.opencode.answerShort" : "screen.opencode.answer")}〕`,
    "",
    "     〔b Build〕〔d  · Claude Opus 5.5 · 6.1s〕",
    "",
    prompt(""),
    prompt(""),
    prompt(""),
    prompt("  〔b Build〕 〔pd ·〕 Claude Opus 5.5 〔pd OpenCode〕"),
    `  〔b ╹〕〔half ${" ".repeat(w - 5)}〕`,
    `  ${fit("〔d ~/openmono:main〕", w - 4 - width(status, cells), cells)}${status}`,
    "",
  ]
  return {
    name: "OpenCode",
    scheme: "opencode",
    label: t("screen.opencode.label"),
    cells,
    cols: w,
    lines,
    input: {
      line: 18,
      kind: "opencode",
      before: "  〔b ┃〕",
      bg: "prompt",
      lead: "  ",
      width: w - 5,
      value: "",
      // The assistant's turn, as the TUI lays it out: a tool row, the answer, then agent, model and time.
      reply: (_, font) => [
        "     〔d → Fetch〕 〔link OpenMonoAll.zip〕",
        "",
        ...(L.small
          ? [`     〔md ${t("screen.opencode.setShort1", { font })}〕`, `     〔md ${t("screen.opencode.setShort2")}〕`]
          : [`     〔md ${t("screen.opencode.set", { font })}〕`]),
        "",
        "     〔b Build〕〔d  · Claude Opus 5.5 · 0.8s〕",
        "",
      ],
    },
  }
}

/** A sparkline of `n` cells, from block heights. */
const spark = (n: number, seed: number) =>
  Array.from({ length: n }, (_, i) => {
    const level = Math.round(3.5 + 2.6 * Math.sin(i / 2.3 + seed) + 1.2 * Math.sin(i * 1.3 + seed * 2))
    return "▁▂▃▄▅▆▇█"[Math.min(7, Math.max(0, level))]
  }).join("")

/** A bar `n` cells long, filled to `fraction` in eighths of a cell. */
const bar = (fraction: number, n: number, colour: string) => {
  const eighths = Math.round(fraction * n * 8)
  const full = Math.floor(eighths / 8)
  const part = eighths % 8
  return `〔${colour} ${"█".repeat(full)}${part ? "▏▎▍▌▋▊▉"[part - 1] : ""}〕〔d ${"░".repeat(n - full - (part ? 1 : 0))}〕`
}

const processes = [
  ["4127", "david", "24", "0", "38.2", "3.6", "1.2G", "12:04.11", "opencode --continue", "\u{f489}", "opencode"],
  ["2210", "dax", "31", "0", "21.7", "2.4", "812M", "3:41.07", "punch build --all --woff2", "\u{f0ad}", "punch"],
  ["918", "jay", "31", "0", "6.4", "0.4", "144M", "41:22.90", "nvim site/src/app.css", "\u{f120}", "nvim"],
  ["3302", "kit", "31", "0", "3.1", "1.5", "508M", "0:58.34", "ghostty", "\u{f120}", "ghostty"],
  ["7781", "ryan", "31", "0", "1.8", "0.3", "96M", "0:07.12", "bun run dev --port 3020", "\u{e76f}", "bun"],
  ["412", "root", "4", "0", "0.9", "0.1", "38M", "9:15.66", "mds_stores", "\u{f002}", "mds_stores"],
]

const processRow = (row: string[], command: string) =>
  ` ${(row[0] ?? "").padStart(5)}  ${(row[1] ?? "").padEnd(7)} ${(row[2] ?? "").padStart(3)} ${(row[3] ?? "").padStart(3)} ${(row[4] ?? "").padStart(6)} ${(row[5] ?? "").padStart(5)} ${(row[6] ?? "").padStart(6)} ${(row[7] ?? "").padStart(9)}  ${command}`

const processSmall = (row: string[], command: string) =>
  ` ${(row[0] ?? "").padStart(5)} ${(row[4] ?? "").padStart(5)} ${(row[6] ?? "").padStart(5)}  ${command}`

const dashboard = (cells: Cells, L: Layout, t: Translate): Screen => {
  const w = L.w
  const nerd = cells === "nerd"
  const icon = (glyph: string) => (nerd ? `${glyph} ` : "")
  const command = (row: string[]) => `${icon(row[9] ?? "")}${(L.small ? row[10] : row[8]) ?? ""}`
  const footer = L.small
    ? fit(
        ` ${keys([["↑↓", t("screen.dashboard.selectShort")], ["k", t("screen.dashboard.kill")], ["q", t("screen.dashboard.quit")]])}`,
        w - 6,
        cells,
      ) + "〔d 14:32〕"
    : fit(
        ` ${keys([
          ["↑↓", t("screen.dashboard.select")],
          ["/", t("screen.dashboard.filter")],
          ["F5", t("screen.dashboard.tree")],
          ["k", t("screen.dashboard.kill")],
          ["q", t("screen.dashboard.quit")],
        ])}`,
        w - 8,
        cells,
      ) + "〔d 14:32:07〕"
  const small = () => [
    top(`${icon("\u{f4bc}")}cpu`, w, cells),
    ...sides(
      [
        // The graph and the bars take the box's width: their figures end on one column, a cell from its side.
        ` 〔c ${spark(w - 10, 0)}〕  〔s 38%〕`,
        "",
        ` core 1  ${bar(0.64, w - 18, "g")}  64%`,
        ` core 2  ${bar(0.41, w - 18, "g")}  41%`,
        ` core 3  ${bar(0.83, w - 18, "y")}  83%`,
      ],
      w - 2,
      cells,
    ),
    bottom(w),
    top(`${icon("\u{efc5}")}mem`, w, cells),
    ...sides(
      [
        ` used   ${bar(0.74, w - 20, "p")}  11.2G`,
        ` cache  ${bar(0.27, w - 20, "p")}   4.1G`,
        nerd ? ` \u{f240} bat  ${bar(0.98, w - 20, "g")}    98%` : ` swap   ${bar(0, w - 20, "g")}   0.0G`,
      ],
      w - 2,
      cells,
    ),
    bottom(w),
    top(`${icon("\u{f0ae}")}proc`, w, cells),
    ...sides(
      [
        `〔d ${processSmall(["PID", "", "", "", "CPU%", "", "RES"], "COMMAND")}〕`,
        `〔inv-a ${fit(processSmall(processes[0] ?? [], command(processes[0] ?? [])), w - 2, cells)}〕`,
        ...processes.slice(1, 5).map((row) => processSmall(row, command(row))),
      ],
      w - 2,
      cells,
    ),
    bottom(w),
  ]
  // The two boxes share the width as they do at 88 columns (50 and 38), and their graphs and bars take what the
  // labels and figures leave.
  const left = Math.round((w * 50) / 88)
  const right = w - left
  const large = () => [
    top(`${icon("\u{f4bc}")}cpu`, left, cells) + top(`${icon("\u{efc5}")}mem`, right, cells),
    ...zip(
      sides(
        [
          ` 〔c ${spark(left - 10, 0)}〕  〔s 38%〕`,
          ` 〔c ${spark(left - 10, 2.1)}〕  〔s 21%〕`,
          "",
          // Nine cells shorter than the graphs, so the cores' percentages end on the graphs' column.
          ` core 1  ${bar(0.64, left - 19, "g")}   64%`,
          ` core 2  ${bar(0.41, left - 19, "g")}   41%`,
          ` core 3  ${bar(0.83, left - 19, "y")}   83%`,
        ],
        left - 2,
        cells,
      ),
      sides(
        [
          ` used   ${bar(0.74, right - 18, "p")}  11.2G`,
          ` cache  ${bar(0.27, right - 18, "p")}   4.1G`,
          nerd ? ` \u{f0a0} ssd  ${bar(0.22, right - 18, "g")}   412G` : ` swap   ${bar(0, right - 18, "g")}   0.0G`,
          nerd ? ` \u{f240} bat  ${bar(0.98, right - 18, "g")}    98%` : ` free   ${bar(0.17, right - 18, "g")}   2.7G`,
          "",
          " load   〔s 2.41  1.97  1.62〕",
        ],
        right - 2,
        cells,
      ),
    ),
    bottom(left) + bottom(right),
    "",
    top(`${icon("\u{f0ae}")}proc`, w, cells),
    ...sides(
      [
        `〔d ${processRow(["PID", "USER", "PRI", "NI", "CPU%", "MEM%", "RES", "TIME"], "COMMAND")}〕`,
        `〔inv-a ${fit(processRow(processes[0] ?? [], command(processes[0] ?? [])), w - 2, cells)}〕`,
        ...processes.slice(1, 5).map((row) => processRow(row, command(row))),
      ],
      w - 2,
      cells,
    ),
    bottom(w),
    "",
    top(`${icon("\u{f1eb}")}net`, w, cells),
    ...sides(
      [` rx  〔c ${spark(w - 20, 1.3)}〕  〔s 4.2 MB/s〕`, ` tx  〔p ${spark(w - 20, 3.7)}〕  〔s 0.6 MB/s〕`],
      w - 2,
      cells,
    ),
    bottom(w),
  ]
  return {
    name: t("screen.dashboard.name"),
    scheme: "night",
    label: t("screen.dashboard.label"),
    cells,
    cols: w,
    // Enter: the footer as a status line, the font ready to download.
    enter: {
      line: rows - 1,
      reply: (_, font) => [
        L.small
          ? ` 〔g ${nerd ? "\u{f019}" : "▶"}〕 〔s ${font}〕 〔g ${t("screen.dashboard.ready")}〕 〔link ${t("screen.download")}〕`
          : fit(
              ` 〔g ${nerd ? "\u{f019}" : "▶"}〕 ${t("screen.download")}  〔s ${font}〕  〔g ${t("screen.dashboard.ready")}〕  〔link OpenMonoAll.zip〕`,
              w - 8,
              cells,
            ) + "〔d 14:32:07〕",
      ],
    },
    lines: full(L.small ? small() : large(), [footer]),
  }
}

/** git log --graph with aligned columns: the graph, the hash, the refs and subject, the author and when. */
const history = (t: Translate) => [
  ["〔r *〕", "3e81b21", `〔y (〕〔c HEAD -> 〕〔g main〕〔y , 〕〔r origin/main〕〔y )〕 ${t("screen.git.subject.1")}`, t("screen.git.short.1"), "David", t("screen.git.ago.1")],
  ["〔r *〕  ", "9a1c4e0", t("screen.git.subject.2"), t("screen.git.short.2"), "David", t("screen.git.ago.2")],
  ["〔r |〕〔g \\〕 ", "", "", "", "", ""],
  ["〔r |〕 〔g *〕", "52d7f13", t("screen.git.subject.3"), t("screen.git.short.3"), "David", t("screen.git.ago.3")],
  ["〔r |〕 〔g *〕", "0be29a4", t("screen.git.subject.4"), t("screen.git.short.4"), "David", t("screen.git.ago.4")],
  ["〔r *〕 〔g |〕", "841e5f6", t("screen.git.subject.5"), t("screen.git.short.5"), "David", t("screen.git.ago.5")],
  ["〔r |〕〔g /〕 ", "", "", "", "", ""],
  ["〔r *〕  ", "2c07a1d", t("screen.git.subject.6"), t("screen.git.short.6"), "David", t("screen.git.ago.6")],
  ["〔r *〕  ", "b81fe02", t("screen.git.subject.7"), t("screen.git.short.7"), "David", t("screen.git.ago.7")],
  ["〔r *〕  ", "77f0b3e", `〔y (〕〔y tag: v0.1〕〔y )〕 ${t("screen.git.subject.8")}`, t("screen.git.short.8"), "David", t("screen.git.ago.8")],
]

const git = (L: Layout, t: Translate): Screen => {
  // The wide log: the graph, the hash and the subject at the left, and the author and the time at the right, each
  // a column that starts on one cell, placed so that the longest time in the page's language ends on the last cell.
  // The subject has the cells between: the command's %<(n,trunc) is that width, counted under the graph's widest
  // rows (3 cells of graph, the hash and their spaces are 12; a space parts the subject from the author).
  const log = history(t)
  const author = L.w - Math.max(...log.map((row) => width(row[5] ?? "", "mono"))) - 7
  const lines = L.small
    ? [
        "〔g ❯〕 git log --graph --oneline -8",
        ...log
          .filter(([, hash]) => hash !== undefined)
          .slice(0, 9)
          .map(([graph, hash, , short]) => (hash ? `${graph} 〔y ${hash}〕 ${short}` : (graph ?? ""))),
        "",
        "〔g ❯〕 git status -s",
        " 〔r M〕 site/src/app.css",
        " 〔r M〕 fonts/…/OpenMono-Regular.ttf",
        "〔g A〕  site/src/components/examples.tsx",
        "〔r ??〕 site/script/check.py",
        "",
        "",
      ]
    : [
        `〔g ❯〕 git log --graph --format='%h %<(${author - 13},trunc)%s %<(6)%an %ar' -9`,
        ...log.map(([graph, hash, subject, , name, when]) =>
          hash ? fit(`${graph} 〔y ${hash}〕 ${subject}`, author) + `〔b ${(name ?? "").padEnd(6)}〕 〔d ${when}〕` : (graph ?? ""),
        ),
        "",
        "〔g ❯〕 git diff --name-only",
        "site/src/app.css",
        "site/src/components/examples.tsx",
        "site/script/fonts.py",
        "fonts/OpenMono/ttf/OpenMono-Regular.ttf",
        "",
        "",
        "",
      ]
  return {
    name: "Git",
    scheme: "gruvbox",
    label: t("screen.git.label"),
    cells: "mono",
    cols: L.w,
    ...(L.small ? {} : { fromRight: true as const }),
    lines,
    input: {
      line: lines.length - 1,
      kind: "shell",
      before: "〔g ❯〕 ",
      reply: (_, font) =>
        L.small
          ? [
              `〔y ${t("screen.git.hint")}〕 ${t("screen.git.missingShort", { font })}`,
              `〔y ${t("screen.git.hint")}〕 ${t("screen.git.getShort")} 〔link OpenMonoAll.zip〕`,
            ]
          : [
              `〔y ${t("screen.git.hint")}〕 ${t("screen.git.missing", { font })}`,
              `〔y ${t("screen.git.hint")}〕 ${t("screen.git.get")} 〔link OpenMonoAll.zip〕`,
            ],
    },
  }
}

/** psql's result table, its columns' widths from the widest cell, the numbers to the right. */
function table(head: string[], body: string[][], right: boolean[]) {
  const widths = head.map((title, i) => Math.max(title.length, ...body.map((row) => plain(row[i] ?? "").length)))
  const rule = (l: string, m: string, r: string) => `〔d ${l}${widths.map((n) => "─".repeat(n + 2)).join(m)}${r}〕`
  const middle = (text: string, n: number) => {
    const left = Math.floor((n - text.length) / 2)
    return " ".repeat(left) + text + " ".repeat(n - text.length - left)
  }
  const cell = (text: string, i: number) => {
    const pad = " ".repeat(Math.max(0, (widths[i] ?? 0) - plain(text).length))
    return right[i] ? pad + text : text + pad
  }
  return [
    rule("┌", "┬", "┐"),
    `〔d │〕${head.map((title, i) => ` 〔s ${middle(title, widths[i] ?? 0)}〕 `).join("〔d │〕")}〔d │〕`,
    rule("├", "┼", "┤"),
    ...body.map((row) => `〔d │〕${row.map((text, i) => ` ${cell(text, i)} `).join("〔d │〕")}〔d │〕`),
    rule("└", "┴", "┘"),
  ]
}

const sql = (L: Layout, t: Translate): Screen => {
  const lines = L.small
    ? [
        "〔d openmono=#〕 〔b SELECT〕 family, styles",
        "〔d openmono-#〕 〔b FROM〕 fonts;",
        ...table(
          ["family", "styles"],
          [
            ["OpenMono", "〔a 90〕"],
            ["OpenMonoKinky", "〔a 90〕"],
            ["OpenMonoNerd", "〔a 4〕"],
          ],
          [false, true],
        ),
        `〔d ${t("screen.sql.rows")}〕`,
        "",
        `〔d ${t("screen.sql.time")} 4.217 ms〕`,
        "",
      ]
    : [
        "〔d openmono=#〕 〔b SELECT〕 family, 〔p count〕(*) 〔b AS〕 styles, 〔p count〕(〔b DISTINCT〕 weight) 〔b AS〕 weights,",
        "〔d openmono-#〕        〔p count〕(〔b DISTINCT〕 width) 〔b AS〕 widths, 〔p max〕(glyphs) 〔b AS〕 glyphs,",
        "〔d openmono-#〕        〔p pg_size_pretty〕(〔p sum〕(bytes)) 〔b AS〕 size, license",
        "〔d openmono-#〕 〔b FROM〕 fonts",
        "〔d openmono-#〕 〔b WHERE〕 format = 〔g 'ttf'〕",
        "〔d openmono-#〕 〔b GROUP BY〕 family, license",
        "〔d openmono-#〕 〔b ORDER BY〕 styles 〔b DESC〕;",
        ...table(
          ["family", "styles", "weights", "widths", "glyphs", "size", "license"],
          [
            ["OpenMono", "〔a 90〕", "〔a 9〕", "〔a 5〕", `〔a ${characters.openmono}〕`, "〔a 55〕 MB", "OFL-1.1"],
            ["OpenMonoKinky", "〔a 90〕", "〔a 9〕", "〔a 5〕", `〔a ${characters.openmono}〕`, "〔a 55〕 MB", "OFL-1.1"],
            ["OpenMonoNerd", "〔a 4〕", "〔a 2〕", "〔a 1〕", `〔a ${characters.nerd}〕`, "〔a 9.6〕 MB", "OFL-1.1, MIT"],
          ],
          [false, true, true, true, true, true, false],
        ),
        `〔d ${t("screen.sql.rows")}〕`,
        "",
        `〔d ${t("screen.sql.time")} 4.217 ms〕`,
        "",
      ]
  return {
    name: "SQL",
    scheme: "paper",
    label: t("screen.sql.label"),
    cells: "mono",
    cols: L.w,
    lines,
    input: {
      line: lines.length - 1,
      kind: "psql",
      before: "〔d openmono=#〕 ",
      // A result, as psql draws it: one row, the font and what to do with it.
      reply: (_, font) => [
        ...table(L.small ? ["font", "action"] : ["font", "action", "license"], [L.small ? [font, `〔link ${t("screen.download")}〕`] : [font, `〔link ${t("screen.download")}〕`, t("screen.sql.free")]], [false, false, false]),
        `〔d ${t("screen.sql.row")}〕`,
        "",
      ],
    },
  }
}

const log = (time: string, level: string, area: string, message: string) =>
  `〔d ${time}〕 ${level === "INFO" ? "INFO " : level === "ERROR" ? "〔inv-s ERROR〕" : `〔s ${level.padEnd(5)}〕`} ${area.padEnd(5)} ${message}`

// The compact log: seconds, a four-letter level, no area.
const brief = (time: string, level: string, message: string) =>
  `〔d ${time}〕 ${level === "INFO" ? "INFO" : level === "ERR" ? "〔inv-s ERR 〕" : `〔s ${level.padEnd(4)}〕`} ${message}`

const logs = (L: Layout, t: Translate): Screen => {
  const w = L.w
  const glyphs = (count: string) => t("screen.logs.glyphs", { count })
  // The rule under the log: its counts, then dashes to the screen's end.
  const rule = (parts: string[]) => {
    const text = `── ${parts.join(" ── ")} `
    return `〔d ${text}${"─".repeat(Math.max(1, w - width(text, "mono")))}〕`
  }
  const lines = L.small
    ? [
        "〔d $〕 tail -f punch/build.log",
        leader(brief("14:02:07", "INFO", "Regular"), glyphs(count(characters.openmono)), w),
        leader(brief("14:02:07", "INFO", "Bold"), glyphs(count(characters.openmono)), w),
        leader(brief("14:02:07", "INFO", "Italic"), glyphs(count(characters.openmono)), w),
        brief("14:02:08", "WARN", t("screen.logs.kernShort")),
        leader(brief("14:02:08", "INFO", "hint 12 ppem"), "ok", w),
        brief("14:02:09", "ERR", t("screen.logs.missingShort")),
        brief("14:02:09", "WARN", t("screen.logs.fallbackShort")),
        leader(brief("14:02:10", "INFO", "Nerd"), glyphs(count(characters.nerd)), w),
        leader(brief("14:02:10", "INFO", `woff2 ${t("screen.logs.files")}`), "55.1 MB", w),
        leader(brief("14:02:11", "INFO", "test 2,180"), t("screen.logs.failed"), w),
        leader(brief("14:02:11", "INFO", "done"), "4.67s", w),
        "〔d ^C〕",
        rule([t("screen.logs.error"), t("screen.logs.warnings")]),
        "",
      ]
    : [
        "〔d $〕 tail -f /var/log/punch/build.log",
        leader(log("14:02:07.114", "INFO", "build", "OpenMono-Regular"), glyphs(count(characters.openmono)), w),
        leader(log("14:02:07.392", "INFO", "build", "OpenMono-Bold"), glyphs(count(characters.openmono)), w),
        leader(log("14:02:07.655", "INFO", "build", "OpenMono-Italic"), glyphs(count(characters.openmono)), w),
        log("14:02:08.010", "WARN", "kern", t("screen.logs.kern")),
        leader(log("14:02:08.233", "INFO", "hint", "12 ppem"), "ok", w),
        log("14:02:08.871", "DEBUG", "cache", t("screen.logs.cache")),
        log("14:02:09.140", "ERROR", "check", t("screen.logs.missing")),
        log("14:02:09.141", "WARN", "check", t("screen.logs.fallback")),
        leader(log("14:02:09.502", "INFO", "build", "OpenMono-Condensed"), glyphs(count(characters.openmono)), w),
        leader(log("14:02:10.002", "INFO", "build", "OpenMonoNerd"), glyphs(count(characters.nerd)), w),
        leader(log("14:02:10.338", "INFO", "woff2", t("screen.logs.files")), "55.1 MB", w),
        leader(log("14:02:11.776", "INFO", "test", t("screen.logs.passed")), t("screen.logs.failed"), w),
        leader(log("14:02:11.780", "INFO", "done", "build"), "4.67s", w),
        "〔d ^C〕",
        rule([t("screen.logs.lines"), t("screen.logs.error"), t("screen.logs.warnings")]),
        "",
      ]
  return {
    name: t("screen.logs.name"),
    scheme: "green",
    label: t("screen.logs.label"),
    cells: "mono",
    cols: w,
    lines,
    input: {
      line: lines.length - 1,
      kind: "shell",
      before: "〔d $〕 ",
      // A log line, on the log's columns, with the download as its value.
      reply: (_, font) => {
        const now = new Date()
        const clock = [now.getHours(), now.getMinutes(), now.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":")
        return L.small
          ? [leader(brief(clock, "INFO", font), `〔link ${t("screen.download")}〕`, w)]
          : [
              leader(
                log(`${clock}.${String(now.getMilliseconds()).padStart(3, "0")}`, "INFO", "font", t("screen.logs.free", { font })),
                "〔link OpenMonoAll.zip〕",
                w,
              ),
            ]
      },
    },
  }
}

/** Sessions as open, close, high and low, one cell each, two cells apart, on rows of 4 points. */
const candles = (count: number) =>
  Array.from({ length: count }, (_, i) => {
    const at = (n: number) => 168 + n * (18 / count) + 3.2 * Math.sin(n / 1.6)
    const open = at(i - 0.6)
    const close = at(i)
    return [open, close, Math.max(open, close) + 1 + 2 * Math.abs(Math.sin(i * 2.1)), Math.min(open, close) - 1 - 2 * Math.abs(Math.cos(i * 1.7))]
  })

const days = ["MON", "TUE", "WED", "THU", "FRI"]

const chart = (count: number) => {
  const sessions = candles(count)
  return [
    ...[190, 186, 182, 178, 174, 170, 166].map((price) => {
      const low = price - 2
      const high = price + 2
      const cell = ([open = 0, close = 0, top = 0, bottom = 0]: number[]) => {
        const colour = close >= open ? "g" : "r"
        if (Math.max(open, close) >= low && Math.min(open, close) < high) return `〔${colour} █〕`
        if (top >= low && bottom < high) return `〔${colour} │〕`
        return " "
      }
      return `〔d  ${price} ┤〕 ${sessions.map((candle) => ` ${cell(candle)} `).join("")}`
    }),
    `〔d     └${sessions.map(() => "──┴").join("")}─〕`,
    `〔d         ${Array.from({ length: Math.floor(count / 2) }, (_, i) => (days[i % days.length] ?? "").padEnd(6)).join("")}〕`,
  ]
}

const quotes = [
  ["OPMN", "OpenMono Holdings", "182.40", "+3.15", "+1.76%", "12.4M", "183.10", "178.65"],
  ["PNCH", "Punch Type Works", "41.07", "−0.62", "−1.49%", "3.1M", "41.90", "40.88"],
  ["KNKY", "Kinky Letters", "12.88", "+0.04", "+0.31%", "907.2K", "13.02", "12.71"],
  ["NERD", "Nerd Fonts Group", "96.15", "+1.20", "+1.26%", "5.6M", "96.40", "94.80"],
  ["IOSV", "Iosevka Systems", "214.90", "−2.75", "−1.26%", "8.8M", "218.30", "213.95"],
]

/**
 * The quote table's eight columns: their widths, and the cells after each one (the last before the trend arrow)
 * where the table is as narrow as it gets, at 88 columns. The symbol and the name start their columns; the figures
 * end theirs.
 */
const quoteWidths = [6, 19, 8, 7, 7, 8, 8, 8]
const quoteGaps = [1, 1, 2, 2, 2, 2, 2, 2]

/**
 * The gaps that put the trend arrow in cell `arrow`: the spare cells shared between the gaps, a whole number each,
 * and any left over one each to the gaps at the right.
 */
const spread = (arrow: number) => {
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
  // A cell of margin, the columns, the gaps, then the arrow.
  const spare = Math.max(0, arrow - 2 - sum(quoteWidths) - sum(quoteGaps))
  const each = Math.floor(spare / quoteGaps.length)
  return quoteGaps.map((gap, index) => gap + each + (index >= quoteGaps.length - (spare % quoteGaps.length) ? 1 : 0))
}

/** A row's cells, each padded to its column. */
const quote = (row: string[]) =>
  quoteWidths.map((cells, index) => (index < 2 ? (row[index] ?? "").padEnd(cells) : (row[index] ?? "").padStart(cells)))

const finance = (L: Layout, t: Translate): Screen => {
  const w = L.w
  // As many sessions as the width has room for, three cells each after the price axis. The wide table ends under
  // the chart's end: its trend arrow, two cells wide, starts in the cell of the last session, and its other columns
  // share the cells before it.
  const sessions = Math.floor((w - (L.small ? 10 : 7)) / 3)
  const gaps = spread(3 * sessions + 6)
  const row = (cells: string[]) => ` ${cells.map((cell, index) => cell + " ".repeat(gaps[index] ?? 0)).join("")}`
  const rowsOf = L.small
    ? [
        `〔a  ${"SYM".padEnd(6)}${"LAST".padStart(9)}${"CHG%".padStart(10)}${"VOL".padStart(9)}〕`,
        ...quotes.map((row) => {
          const up = (row[3] ?? "").startsWith("+")
          return ` ${(row[0] ?? "").padEnd(6)}${(row[2] ?? "").padStart(9)}〔${up ? "g" : "r"} ${(row[4] ?? "").padStart(10)}〕${(row[5] ?? "").padStart(9)} 〔${up ? "g" : "r"} ${up ? "↑" : "↓"}〕`
        }),
      ]
    : [
        `〔a ${row(quote(["SYM", "NAME", "LAST", "CHG", "CHG%", "VOL", "HIGH", "LOW"])).trimEnd()}〕`,
        ...quotes.map((item) => {
          const colour = (item[3] ?? "").startsWith("+") ? "g" : "r"
          // The change and its percentage, and the arrow, in the colour of the day.
          return `${row(quote(item).map((cell, index) => (index === 3 || index === 4 ? `〔${colour} ${cell}〕` : cell)))}〔${colour} ${colour === "g" ? "↑" : "↓"}〕`
        }),
      ]
  return {
    name: t("screen.finance.name"),
    scheme: "terminal",
    label: t("screen.finance.label"),
    cells: "mono",
    cols: w,
    // Enter: a line under the key hints quotes the font.
    enter: {
      line: rows - 1,
      below: true,
      reply: (_, font) => [
        L.small
          ? ` 〔g ▲〕 ${t("screen.finance.freeShort", { font })}  〔link ${t("screen.download")}〕`
          : ` 〔g ▲〕 ${t("screen.finance.free", { font })}  〔d ${t("screen.download")}〕 〔link OpenMonoAll.zip〕`,
      ],
    },
    lines: full(
      [
        L.small
          ? `〔inv-a ${fit(" OPMN  182.40  ↑ +3.15  +1.76%", w)}〕`
          : `〔inv-a ${fit(" OPMN  OpenMono Holdings  US Equity", w - 49)}LAST 182.40  ↑ +3.15  +1.76%   VOL 12.4M  14:32 〕`,
        "",
        ...chart(sessions),
        "",
        ...rowsOf,
      ],
      [
        L.small
          ? ` ${keys([["1", t("screen.finance.chart")], ["2", t("screen.finance.news")], ["3", t("screen.finance.peers")]])}`
          : ` ${keys([
              ["1", t("screen.finance.chart")],
              ["2", t("screen.finance.news")],
              ["3", t("screen.finance.peers")],
              ["4", t("screen.finance.options")],
              ["5", t("screen.finance.alerts")],
              ["6", t("screen.finance.holders")],
            ])}`,
      ],
    ),
  }
}

/** An editor: numbered code (〔n …〕 numbers), ~ rows, the status line. */
const editor = (cells: Cells, L: Layout, t: Translate): Screen => {
  const w = L.w
  const nerd = cells === "nerd"
  const number = (n: number) => `〔n ${String(n).padStart(3)}〕 `
  const code = L.small
    ? [
        "〔p import〕 { glyphs } 〔p from〕 〔y \"./font\"〕",
        "",
        "〔p const〕 〔c width〕 = (s: 〔a string〕) 〔p =>〕",
        "  [...s].〔c reduce〕((n, c) 〔p =>〕",
        "    n + (cells(c) !== 〔y 2〕 ? 〔y 1〕 : 〔y 2〕), 〔y 0〕)",
        "",
        "〔p const〕 〔c fits〕 = (s: 〔a string〕) 〔p =>〕",
        "  width(s) <= 〔y 40〕",
        "",
        "〔p for〕 (〔p const〕 line 〔p of〕 lines) {",
      ]
    : nerd
      ? [
          "〔p import〕 { glyphs } 〔p from〕 〔y \"./font\"〕",
          "",
          "〔p export const〕 〔c width〕 = (s: 〔a string〕) 〔p =>〕",
          "  [...s].〔c reduce〕((n, c) 〔p =>〕",
          "    n + (cells(c) !== 〔y 2〕 ? 〔y 1〕 : 〔y 2〕), 〔y 0〕)",
          "",
          "〔p const〕 〔c fits〕 = (s: 〔a string〕, n = 〔y 80〕) 〔p =>〕 width(s) <= n",
          "",
          "〔p for〕 (〔p const〕 line 〔p of〕 lines) {",
        ]
      : [
          "〔p import〕 { glyphs } 〔p from〕 〔y \"./font\"〕",
          "",
          "〔p export const〕 〔c width〕 = (text: 〔a string〕): 〔a number〕 〔p =>〕",
          "  [...text].〔c reduce〕((sum, char) 〔p =>〕 {",
          "    〔p const〕 cells = glyphs.〔c get〕(char)?.cells ?? 〔y 1〕",
          "    〔p return〕 cells !== 〔y 2〕 ? sum + 〔y 1〕 : sum + 〔y 2〕",
          "  }, 〔y 0〕)",
          "",
          "〔p const〕 〔c fits〕 = (s: 〔a string〕, cols = 〔y 80〕) 〔p =>〕 width(s) <= cols",
          "",
          "〔p for〕 (〔p const〕 line 〔p of〕 lines) {",
        ]
  const current = code.length + 1
  const tabs = nerd
    ? [
        `〔bar ${fit(
          L.small ? " 〔c \u{e7ba}〕 〔s rows.tsx〕 〔d \u{f00d}〕  〔d \u{e749} app.css〕" : " 〔c \u{e7ba}〕 〔s rows.tsx〕 〔d \u{f00d}〕  〔d \u{e7ba} hero.tsx  \u{e749} app.css〕",
          w,
          cells,
        )}〕`,
      ]
    : []
  const right = L.small ? "〔d 12:3〕 " : nerd ? "〔d tsx  utf-8  12:3〕 " : "〔d ts  utf-8  12:3〕 "
  const status = nerd
    ? `〔inv-a  NORMAL 〕〔pl-bar 〔a \u{e0b0}〕〕〔bar ${fit(L.small ? " 〔c \u{e7ba}〕 rows.tsx 〔d [+]〕" : " \u{e0a0} main  〔c \u{e7ba}〕 rows.tsx 〔d [+]〕  〔y \u{f071} 1〕", w - 9 - width(right, cells), cells)}${right}〕`
    : `〔inv-a  NORMAL 〕〔bar ${fit(" width.ts 〔d [+]〕", w - 8 - width(right, cells), cells)}${right}〕`
  // An empty row parts the status line from the rows above it.
  const lines = full([...tabs, ...code.map((line, index) => number(index + 1) + line), "", `${number(current + 1)}}`], ["", status]).map(
    (line, index) => (line === "" && index > tabs.length + current && index < rows - 2 ? "〔n   ~〕" : line),
  )
  return {
    name: t("screen.editor.name"),
    scheme: "rose",
    label: t("screen.editor.label"),
    cols: w,
    cells,
    lines,
    input: {
      line: tabs.length + current - 1,
      kind: "editor",
      before: "",
      bg: "line",
      lead: `〔ns ${String(current).padStart(3)}〕 `,
      width: w,
      value: L.small
        ? "  if (!fits(line)) warn(line)"
        : nerd
          ? `  if (!fits(line)) warn(\`\${line} -> ${t("screen.editor.wraps")}\`)`
          : `  if (!fits(line)) console.warn(\`\${line} -> ${t("screen.editor.wraps")}\`)`,
      // A message on the command line, as vim prints one.
      reply: (_, font) => [
        L.small
          ? `〔s :download〕 〔link ${font}〕`
          : `〔s :download〕 ${font}  〔link OpenMonoAll.zip〕  〔d ${t("screen.editor.own")}〕`,
      ],
    },
  }
}

const nerdPrompt = (L: Layout): Screen => {
  const w = L.w
  const path = L.small ? "~/om" : "~/openmono"
  const segment = (colour: string, inside: string) =>
    `〔inv-b  \u{f07c} ${path} 〕〔pl-bg 〔b \u{e0b0}〕〕〔inv-${colour} ${inside} 〕〔${colour} \u{e0b0}〕`
  const end = L.small ? 30 : 62
  const lines = full(
    [
      L.small
        ? segment("g", " \u{e0a0} main \u{f00c}")
        : fit(`${segment("g", " \u{e0a0} main \u{f00c}")} 〔d \u{e718} v24.1  \u{e7a8} 1.89  \u{e73c} 3.13〕`, w - 13, "nerd") + "〔d \u{f017} 14:30:12〕",
      "〔p ❯〕 ls site/src",
      L.small
        ? "〔b \u{f07b} components〕 〔b \u{f07b} lib〕 〔b \u{f07b} routes〕"
        : "〔b \u{f07b} components〕  〔b \u{f07b} design〕  〔b \u{f07b} lib〕  〔b \u{f07b} routes〕  〔b \u{f07b} styles〕  〔b \u{f07b} assets〕",
      L.small
        ? "〔b \u{e7ba}〕 app.tsx  〔c \u{e749}〕 app.css"
        : "〔b \u{e7ba}〕 app.tsx      〔b \u{e7ba}〕 entry-client.tsx   〔b \u{e7ba}〕 entry-server.tsx   〔c \u{e749}〕 app.css   〔y \u{e60b}〕 tsconfig.json",
      "",
      segment("y", " \u{e0a0} main \u{f044} 2 \u{f067} 1"),
      "〔p ❯〕 bun run build",
      leader(L.small ? "〔g ✓〕 fonts" : "〔g ✓〕 fonts   〔d 184 files, 30.5 MB〕", "〔d 1.2s〕", end, "nerd"),
      leader(L.small ? "〔g ✓〕 site" : "〔g ✓〕 site    〔d 42 routes, 3 families〕", "〔d 3.4s〕", end, "nerd"),
      leader(L.small ? "〔y ⚠〕 size" : "〔y ⚠〕 size    〔d app.css is 41 KB, over its 40 KB budget〕", "〔d 0.1s〕", end, "nerd"),
      leader(L.small ? "〔r ✗〕 check" : "〔r ✗〕 check   〔d 1 broken link: /beta〕", "〔d 0.9s〕", end, "nerd"),
      "",
      L.small
        ? segment("r", " \u{e0a0} \u{f00d} 1")
        : fit(segment("r", " \u{e0a0} main \u{f00d} 1"), w - 22, "nerd") + "〔d took 4.6s  \u{f017} 14:32:05〕",
      "",
    ],
    [
      L.small
        ? `〔inv-p  NORMAL 〕〔pl-bar 〔p \u{e0b0}〕〕〔bar ${fit(" \u{e628} build.ts", w - 9 - 6, "nerd")}〔d \u{f240} 98%〕 〕`
        : `〔inv-p  NORMAL 〕〔pl-bar 〔p \u{e0b0}〕〕〔bar ${fit(" \u{e0a0} main  \u{e628} build.ts 〔d \u{e0b1}〕 \u{f071} 0  \u{f05a} 2", w - 9 - 20, "nerd")}〔d utf-8  \u{f240} 98%〕 〕`,
    ],
  )
  return {
    name: "Prompt",
    scheme: "opencode",
    label: "A Powerline prompt with git and language segments",
    cells: "nerd",
    cols: w,
    lines,
    input: {
      line: 13,
      kind: "shell",
      before: "〔p ❯〕 ",
      reply: (typed, font) =>
        L.small
          ? [`〔inv-g  \u{f019} ${font} 〕〔g \u{e0b0}〕 〔link download〕`]
          : [
              `〔y \u{f071}〕 〔d ${(typed.split(" ")[0] ?? "").slice(0, 12)}: this prompt is only drawn; yours can look like it〕`,
              `〔inv-g  \u{f019} ${font} 〕〔g \u{e0b0}〕 〔link OpenMonoAll.zip〕 〔d for your own prompt, all three families〕`,
            ],
    },
  }
}

const commits = [
  ["〔r ●〕   ", "3e81b21", "〔g \u{e729} main〕 Cut the Nerd icons", "Cut the icons", "David", "2h"],
  ["〔r ●〕〔p ─╮〕 ", "9a1c4e0", "〔p \u{e727}〕 Merge branch 'widths'", "Merge widths", "David", "5h"],
  ["〔r │〕 〔p ●〕 ", "52d7f13", "Narrow the cell to 450 units", "Narrow cell", "David", "6h"],
  ["〔r │〕 〔p ●〕 ", "0be29a4", "Draw the condensed a", "Condensed a", "David", "7h"],
  ["〔r ●〕 〔p │〕 ", "841e5f6", "Every character, one cell", "One cell", "David", "1d"],
  ["〔r ●〕〔p ─╯〕 ", "2c07a1d", "Ten thousand signs, sewn in", "Sew signs", "David", "2d"],
  ["〔r ●〕   ", "b81fe02", "Kern the T and the y", "Kern T,y", "David", "3d"],
  ["〔r ●〕   ", "77f0b3e", "〔c \u{f02b} v0.1〕 First cut of OpenMono", "First cut", "David", "4d"],
]

const changes = [
  ["〔y \u{f044}〕", "site/src/app.css", "app.css", 48, 3],
  ["〔y \u{f044}〕", "fonts/OpenMono/ttf/OpenMono-Regular.ttf", "Regular.ttf", 0, 0],
  ["〔g \u{f067}〕", "site/src/components/examples.tsx", "examples.tsx", 212, 0],
  ["〔r \u{f068}〕", "site/script/old-subset.py", "old-subset.py", 0, 86],
] as const

const nerdGit = (L: Layout): Screen => {
  const w = L.w
  const stat = (add: number, del: number) =>
    add + del === 0 ? "〔d bin〕" : `〔g ${add ? `+${add}` : ""}〕${add && del ? " " : ""}〔r ${del ? `−${del}` : ""}〕`
  return {
    name: "Git",
    scheme: "gruvbox",
    label: "A git log with icons and a branch graph",
    cells: "nerd",
    cols: w,
    // Enter: the footer as lazygit's status line, the font ready to fetch.
    enter: {
      line: rows - 1,
      reply: (_, font) => [
        L.small
          ? `〔g \u{f019}〕 ${font} 〔link download〕`
          : `〔g \u{f019}〕 Fetching ${font} for your own terminal: 〔link OpenMonoAll.zip〕  〔d all three families〕`,
      ],
    },
    lines: full(
      [
        L.small
          ? "〔g \u{e725}〕 〔s main〕 〔g \u{f062}1〕 〔d \u{f063}0〕  〔r \u{f09b}〕 〔d openmono〕"
          : fit("〔g \u{e725}〕 〔s main〕  〔g \u{f062}1〕 〔d \u{f063}0〕   〔r \u{f09b}〕 〔d anomalyco/openmono〕", w - 16, "nerd") +
            "〔d \u{f017} fetched 2m ago〕",
        `〔d ${"─".repeat(w)}〕`,
        ...commits.map(([graph, hash, message, short, author, age]) =>
          L.small
            ? fit(`${graph}〔y ${hash}〕 ${short}`, w - 3, "nerd") + `〔d ${(age ?? "").padStart(3)}〕`
            : // The author and the age at the right: the age ends on the last cell.
              fit(`${graph}〔y ${hash}〕 ${message}`, w - 17, "nerd") + `〔b ${(author ?? "").padEnd(8)}〕 〔d ${(age ?? "").padStart(8)}〕`,
        ),
        "",
        "〔s Changes〕 〔d (4)〕",
        ...changes.map(([icon, path, short, add, del]) =>
          L.small
            ? fit(` ${icon} ${short}`, w - 9, "nerd") + fit(stat(add, del), 9, "nerd")
            : fit(` ${icon} ${path}`, 56, "nerd") +
              fit(stat(add, del), 12, "nerd") +
              (add + del ? `〔g ${"+".repeat(Math.round((add / 300) * 18))}〕〔r ${"−".repeat(Math.round((del / 300) * 18))}〕` : ""),
        ),
      ],
      [
        L.small
          ? keys([["c", "commit"], ["p", "push"], ["q", "quit"]])
          : keys([["c", "commit"], ["m", "merge"], ["p", "pull request"], ["s", "stash"], ["P", "push"], ["q", "quit"]]),
      ],
    ),
  }
}

/** OpenCode's mark as a solid in the cell grid, to drag around (motion.tsx). */
const motion = (cells: Cells, L: Layout, t: Translate): Screen => ({
  name: t("screen.motion.name"),
  scheme: "opencode",
  label: t("screen.motion.label"),
  cells,
  cols: L.w,
  lines: [],
  motion: true,
  small: L.small,
})

const both = (build: (L: Layout) => Screen[]) =>
  Object.fromEntries(layoutNames.map((name) => [name, build(layouts[name])])) as Record<LayoutName, Screen[]>

/** Each page's screens, in tab order, in every layout, in the page's language. */
export const screensFor = (t: Translate) => ({
  openmono: both((L) => [
    files("mono", L, t),
    opencode("mono", L, t),
    dashboard("mono", L, t),
    git(L, t),
    sql(L, t),
    logs(L, t),
    finance(L, t),
    editor("mono", L, t),
    motion("mono", L, t),
  ]),
  kinky: both((L) => [editor("mono", L, t), opencode("mono", L, t), git(L, t), sql(L, t), motion("mono", L, t)]),
  nerd: both((L) => [
    nerdPrompt(L),
    files("nerd", L, t),
    opencode("nerd", L, t),
    dashboard("nerd", L, t),
    nerdGit(L),
    editor("nerd", L, t),
    motion("nerd", L, t),
  ]),
})
