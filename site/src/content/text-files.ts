import { count, kinky, nerd, styles } from "~/content/facts"
import { site } from "~/lib/site"
import packageJson from "../../package.json"

/**
 * The site's plain-text files, after opencode.ai's (its src/lib/humans.txt and src/lib/legal/security.txt):
 * /humans.txt, who made OpenMono and what it is built on, and /.well-known/security.txt (RFC 9116), where to report
 * a vulnerability. script/agents.ts writes them into public/ with the Markdown and llms.txt. They state only what
 * the site and the README state: no names or handles that are not there.
 */

// OPENMONO in opencode.ai's block letters (its humans.txt draws OPENCODE the same way): each letter four cells
// wide and three rows tall, the m five wide, the p's stem running down into the third row. The font has every
// character here (the block elements and the box-drawing line).
const wordmark = [
  "█▀▀█ █▀▀█ █▀▀█ █▀▀▄ █▀█▀█ █▀▀█ █▀▀▄ █▀▀█",
  "█  █ █  █ █▀▀▀ █  █ █ █ █ █  █ █  █ █  █",
  "▀▀▀▀ █▀▀▀ ▀▀▀▀ ▀  ▀ ▀ ▀ ▀ ▀▀▀▀ ▀  ▀ ▀▀▀▀",
]

const columns = [...(wordmark[0] ?? "")].length
const margin = "    "

// When humans.txt was last written by hand: change it with the file's content.
const updated = "27 November 2026"

const centre = (text: string) => " ".repeat(Math.max(0, Math.floor((columns - [...text].length) / 2))) + text
const rule = (title: string) => {
  const room = columns - title.length - 2
  return `${"─".repeat(Math.floor(room / 2))} ${title} ${"─".repeat(Math.ceil(room / 2))}`
}
const leader = (label: string, value: string) => `${label} ${".".repeat(Math.max(1, columns - label.length - value.length - 2))} ${value}`

// "2.1.0" is "2", "1.9.17" is "1.9".
const version = (name: keyof typeof packageJson.dependencies, parts: number) =>
  packageJson.dependencies[name].replace(/^[^\d]*/, "").split(/[.-]/).slice(0, parts).join(".")

/** /humans.txt */
export function humans() {
  const lines = [
    "",
    "",
    ...wordmark,
    "",
    "",
    centre("THE OPEN SOURCE MONO FONT"),
    "",
    centre("A TYPEFACE BY ANOMALY"),
    "",
    "",
    rule("THE FAMILIES"),
    "",
    leader("OpenMono", `${styles} styles`),
    leader("OpenMono Nerd", `${nerd.styles.length} styles, ${count(nerd.icons)} icons`),
    leader("OpenMono Kinky", `${styles} styles, ${kinky.letters.length} letters`),
    "",
    "",
    rule("CREDITS"),
    "",
    leader("Made by", "Anomaly, anoma.ly"),
    leader("Built on", "Iosevka, Belleve Invis"),
    leader("Icons in OpenMono Nerd", "Nerd Fonts"),
    leader("Built with", "Punch"),
    leader("License", "SIL OFL 1.1"),
    "",
    "",
    rule("THE SITE"),
    "",
    leader("Framework", `SolidStart ${version("@solidjs/start", 1)}, Solid ${version("solid-js", 2)}`),
    leader("Build", `Vite ${version("vite", 1)}, Nitro ${version("nitro", 1)}`),
    leader("Runtime", "Bun"),
    leader("Hosting", "Cloudflare"),
    leader("Typeface", "OpenMono"),
    "",
    "",
    centre(site.repo.replace("https://", "")),
    "",
    centre(`last updated ${updated}`),
    "",
    "",
    centre("###"),
  ]
  return lines.map((line) => (line ? margin + line : "")).join("\n") + "\n"
}

const day = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

/**
 * /.well-known/security.txt. It expires a year after the day it is written, at midnight UTC, so each build renews
 * it. The repository has no security policy file, so the file has no Policy line.
 */
export function security(now = new Date()) {
  const expires = new Date(Date.UTC(now.getUTCFullYear() + 1, now.getUTCMonth(), now.getUTCDate()))
  const line = `# ${"-".repeat(78)}`
  const row = (left: string, right: string) => `# | ${left.padEnd(18)} | ${right.padEnd(53)} |`
  const edge = `# +${"-".repeat(20)}+${"-".repeat(55)}+`
  return (
    [
      "#        1         2         3         4         5         6         7         8",
      "#...:....|....:....|....:....|....:....|....:....|....:....|....:....|....:....|",
      line,
      ...wordmark.map((text) => `# ${text}`),
      "#",
      `# ${site.origin.replace("https://", "").toUpperCase()} · SECURITY CONTACTS · RFC 9116`,
      line,
      "# OpenMono security contacts. Please report vulnerabilities privately.",
      "#",
      "# REPORTING CHANNELS",
      edge,
      row("Channel", "Use"),
      edge,
      row("GitHub advisory", "private, on the openmono repository"),
      row("security@anoma.ly", "by email"),
      edge,
      "#",
      "# FILE",
      edge,
      row("Field", "Value"),
      edge,
      row("Expires", day(expires)),
      row("Language", "English"),
      edge,
      line,
      `Contact: ${site.repo}/security/advisories/new`,
      "Contact: mailto:security@anoma.ly",
      `Expires: ${expires.toISOString()}`,
      "Preferred-Languages: en",
      `Canonical: ${site.origin}/.well-known/security.txt`,
      line,
    ].join("\n") + "\n"
  )
}
