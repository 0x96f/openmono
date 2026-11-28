/**
 * The words of the "In use" screens (components/screens.tsx, examples.tsx, motion.tsx): what a person wrote in them
 * (the prompt and the answer in OpenCode, the commit subjects, the log's messages), the labels a program would
 * translate (key hints, git's hints, psql's row count), each screen's answer to Enter, the tabs' names and the
 * screens' descriptions for a screen reader. English, and the source the translations are made from
 * (src/i18n/source.ts, under `screen.`).
 *
 * Not here, because they are the same in every language: commands and their flags, file and folder names, code,
 * SQL, process names, tickers and company names, numbers, hashes and branch names, and the headings a program
 * prints in English wherever it runs (PID USER …, SYM NAME …, cpu, mem, core, NORMAL, yaw, pitch, tree's count of
 * directories and files, the chart's days).
 *
 * The screens are a grid of cells, in four layouts (components/screens.tsx, `layouts`): 112 or 88 across, or the
 * phone's content on 60 or 40, and every row is padded to its columns. So each string has a slot (`slots` below):
 * the most cells it may take, measured for the narrower layout of its kind, 88 or 40; the wider one only adds empty
 * cells. A string with `Short` in its name is the phone's.
 * `{{font}}` is the family's name (OpenMono), and `{{count}}` the number of glyphs the log writes (3,527 or 14,429).
 */
export const screenCopy = {
  // The link's word where a screen has no room for the file's name, and the label before the file's name.
  download: "download",
  files: {
    name: "Files",
    label: "A tree listing of the fonts folder, in amber on black",
    // After the zip's name, in the answer to Enter.
    other: "{{font}} and the other two families",
  },
  opencode: {
    label: "An OpenCode session: a prompt, an edit with its diff, the answer, and the prompt box",
    ask: "Show the share of context in use in the status bar, as a whole percent.",
    askShort: "Show context in the status bar.",
    answer: "The bar now shows the context in use as a whole percent, after the model's name.",
    answerShort: "The bar shows it as a percent.",
    // The answer to Enter: one row, or two on a phone.
    set: "That was set in {{font}}. Download it to set your own sessions in it.",
    setShort1: "That was set in {{font}}.",
    setShort2: "Download it for your sessions.",
  },
  dashboard: {
    name: "Dashboard",
    label: "A system monitor: CPU and memory charts and a process table",
    // The key hints at the foot.
    select: "select",
    selectShort: "sel",
    filter: "filter",
    tree: "tree",
    kill: "kill",
    quit: "quit",
    // The answer to Enter: "download OpenMono ready".
    ready: "ready",
  },
  git: {
    label: "A git commit graph and the changes",
    // The commit subjects, newest first, and each one's short form for a phone.
    subject: {
      "1": "Cut the Nerd icons",
      "2": "Merge branch 'widths'",
      "3": "Narrow the cell to 450 units",
      "4": "Draw the condensed a",
      "5": "Every character, one cell",
      "6": "Ten thousand signs, sewn in",
      "7": "Kern the T and the y",
      "8": "First cut of OpenMono",
    },
    short: {
      "1": "Cut the icons",
      "2": "Merge 'widths'",
      "3": "Narrow the cell",
      "4": "Condensed a",
      "5": "One cell each",
      "6": "Sew in signs",
      "7": "Kern T,y",
      "8": "First cut",
    },
    // When each was committed, as git writes it.
    ago: {
      "1": "2 hours ago",
      "2": "5 hours ago",
      "3": "6 hours ago",
      "4": "7 hours ago",
      "5": "1 day ago",
      "6": "2 days ago",
      "7": "3 days ago",
      "8": "4 days ago",
    },
    // The answer to Enter, as git's hints: the word before each line, then the two lines (the zip's name follows
    // the second).
    hint: "hint:",
    missing: "{{font}} isn't installed on this machine yet.",
    get: "To set your own terminal and editor in it, download",
    missingShort: "{{font}} isn't installed.",
    getShort: "Get it:",
  },
  sql: {
    label: "A SQL query and its result table",
    // Under a result, as psql writes them.
    rows: "(3 rows)",
    row: "(1 row)",
    time: "Time:",
    // The license column of the answer to Enter.
    free: "free",
  },
  logs: {
    name: "Logs",
    label: "A build log with aligned timestamps, levels and values",
    glyphs: "{{count}} glyphs",
    files: "90 files",
    passed: "2,180 passed",
    failed: "0 failed",
    kern: "pair T,y tighter than 120 units, kept at 96",
    kernShort: "kern T,y kept at 96",
    cache: "hit 412, miss 3, 1.2 MB on disk",
    missing: "U+2713 has no glyph in OpenMono-Regular",
    missingShort: "U+2713 has no glyph",
    fallback: "falling back to U+221A",
    fallbackShort: "falls back to U+221A",
    // The rule under the log.
    lines: "14 lines",
    error: "1 error",
    warnings: "2 warnings",
    // The answer to Enter, as a log line.
    free: "{{font}} is free to use",
  },
  finance: {
    name: "Finance",
    label: "A stock ticker: a candle chart and a price table",
    // The key hints at the foot.
    chart: "Chart",
    news: "News",
    peers: "Peers",
    options: "Options",
    alerts: "Alerts",
    holders: "Holders",
    // The answer to Enter.
    free: "{{font}} is free to use",
    freeShort: "{{font}}, free",
  },
  editor: {
    name: "Editor",
    label: "A code editor with line numbers, ligatures and a status line",
    // In the string the typed line warns with: `${line} -> wraps`.
    wraps: "wraps",
    // After the zip's name, in the answer to Enter.
    own: "for your own editor, free",
  },
  motion: {
    name: "Motion",
    label: "OpenCode's mark as a solid, drawn in OpenMono's characters",
    // After the label, for a screen reader.
    how: "Drag it, or use the arrow keys, to turn it; A shows or hides the axes, M changes how it is drawn, R turns it back.",
    view: "3D view",
    // The key hints: "drag" is on a key, like the arrows.
    drag: "drag",
    spin: "spin",
    turn: "turn",
    axes: "axes",
    mode: "mode",
    reset: "reset",
    dragShort: "drag",
    spinShort: "spin",
    axesShort: "axes",
    resetShort: "reset",
    // The answer to Enter: "free to use · download OpenMono".
    free: "free to use",
    download: "download {{font}}",
  },
}

const each = (prefix: string, cells: number) => Object.fromEntries(Array.from({ length: 8 }, (_, index) => [`${prefix}.${index + 1}`, cells]))

/**
 * The most cells each string may take (its id without `screen.`), measured as the screens measure: the arrows, the
 * ellipsis and the shapes are two cells, `{{font}}` is OpenMono and `{{count}}` the longer number, 14,429. The descriptions for a screen reader have no slot. The check (src/i18n/check.ts) fails a translation that
 * is wider, and also builds every screen in every layout to see that each row still ends on its column.
 */
export const slots: Record<string, number> = {
  download: 12,
  "files.name": 12,
  "files.other": 55,
  "opencode.ask": 81,
  "opencode.askShort": 33,
  "opencode.answer": 81,
  "opencode.answerShort": 33,
  "opencode.set": 81,
  "opencode.setShort1": 33,
  "opencode.setShort2": 33,
  "dashboard.name": 12,
  "dashboard.select": 10,
  "dashboard.selectShort": 6,
  "dashboard.filter": 10,
  "dashboard.tree": 10,
  "dashboard.kill": 6,
  "dashboard.quit": 6,
  "dashboard.ready": 8,
  ...each("git.subject", 50),
  "git.subject.1": 26,
  "git.subject.8": 38,
  ...each("git.short", 27),
  ...each("git.ago", 15),
  "git.hint": 9,
  "git.missing": 78,
  "git.get": 62,
  "git.missingShort": 30,
  "git.getShort": 14,
  "sql.rows": 24,
  "sql.row": 24,
  "sql.time": 12,
  "sql.free": 12,
  "logs.name": 12,
  "logs.glyphs": 17,
  "logs.files": 10,
  "logs.passed": 20,
  "logs.failed": 13,
  "logs.kern": 63,
  "logs.kernShort": 26,
  "logs.cache": 63,
  "logs.missing": 63,
  "logs.missingShort": 26,
  "logs.fallback": 63,
  "logs.fallbackShort": 26,
  "logs.lines": 16,
  "logs.error": 12,
  "logs.warnings": 14,
  "logs.free": 45,
  "finance.name": 12,
  "finance.chart": 9,
  "finance.news": 9,
  "finance.peers": 9,
  "finance.options": 10,
  "finance.alerts": 10,
  "finance.holders": 10,
  "finance.free": 54,
  "finance.freeShort": 22,
  "editor.name": 12,
  "editor.wraps": 20,
  "editor.own": 51,
  "motion.name": 12,
  "motion.view": 20,
  "motion.drag": 6,
  "motion.spin": 6,
  "motion.turn": 6,
  "motion.axes": 6,
  "motion.mode": 5,
  "motion.reset": 6,
  "motion.dragShort": 4,
  "motion.spinShort": 4,
  "motion.axesShort": 5,
  "motion.resetShort": 5,
  "motion.free": 11,
  "motion.download": 17,
}

/** What a slot is measured with. */
export const slotValues = { font: "OpenMono", count: "14,429" }
