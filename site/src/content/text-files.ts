import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { count, kinky, nerd, release, styles } from "~/content/facts"
import { site } from "~/lib/site"
import packageJson from "../../package.json"

/**
 * The site's plain-text files, after opencode.ai's (its src/lib/humans.txt and src/lib/legal/security.txt):
 * /humans.txt, who made OpenMono and what it is built on, and /.well-known/security.txt (RFC 9116), where to report
 * a vulnerability, and /licenses.txt, the licenses of the libraries in the pages' scripts. script/agents.ts writes
 * them into public/ with the Markdown and llms.txt. They state only what the site and the README state: no names or
 * handles that are not there.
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

// The fonts' release day (facts.ts), which a build of the same release writes the same.
const released = new Date(`${release.date}T00:00:00Z`)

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
    centre(`last updated ${day(released)}`),
    "",
    "",
    centre("###"),
  ]
  return lines.map((line) => (line ? margin + line : "")).join("\n") + "\n"
}

const day = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

/**
 * /.well-known/security.txt. It expires six months after the fonts' release day (facts.ts), at midnight UTC, so a
 * build is the same on any day and each release renews it. Its policy is the repository's SECURITY.md.
 */
export function security(from = released) {
  const expires = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 6, from.getUTCDate()))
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
      `Policy: ${site.repo}/blob/HEAD/SECURITY.md`,
      `Canonical: ${site.origin}/.well-known/security.txt`,
      line,
    ].join("\n") + "\n"
  )
}

/**
 * The libraries in the pages' scripts, each under the MIT License: the client bundles (Vite's `build.license` report
 * lists the same, with Vite's own preload helper) and seroval, which writes the data the page hydrates from into its
 * HTML. Check the list when a dependency is added: build with `license: true` under `build` in vite.config.ts and
 * read .output/public/.vite/license.md.
 */
export const bundled = ["solid-js", "@solidjs/router", "@solidjs/meta", "@solidjs/start", "radix3", "seroval", "vite"]

const modules = path.join(import.meta.dir, "..", "..", "node_modules")

// @solidjs/meta ships no license file: its package.json gives the license and the author.
const mit = (holder: string) => `MIT License

Copyright (c) ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`

/** A package's version, license and license text, as installed. */
function notice(name: string) {
  const folder = path.join(modules, name)
  const manifest = JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8"))
  const file = ["LICENSE", "LICENSE.md"].map((file) => path.join(folder, file)).find((file) => existsSync(file))
  // Vite's file goes on with the licenses of the packages it bundles into its own command, which no page carries.
  const text = file
    ? readFileSync(file, "utf8").split("\n# Licenses of bundled dependencies")[0]!.replace(/^# Vite core license\n+/, "").trim()
    : mit(manifest.author)
  // @solidjs/start's package.json names no license: its file is the MIT License.
  const license: string = manifest.license ?? (text.startsWith("MIT License") ? "MIT" : "see below")
  return { name, version: manifest.version as string, license, text }
}

/**
 * The icon sets whose icons the page draws, in OpenMono Nerd's `icons` file (script/fonts.py): each set's Nerd Fonts
 * code points and license, after fonts/OpenMonoNerd/NERD-FONTS.md, and its file in that folder's licenses/.
 */
export const iconSets = [
  { name: "Powerline Symbols", ranges: [[0xe0a0, 0xe0a2], [0xe0b0, 0xe0b3]], license: "MIT", file: "powerline-symbols.txt" },
  { name: "Powerline Extra Symbols", ranges: [[0xe0a3, 0xe0a3], [0xe0b4, 0xe0c8], [0xe0ca, 0xe0ca], [0xe0cc, 0xe0d7]], license: "MIT", file: "powerline-extra.txt" },
  { name: "Seti-UI and the Nerd Fonts icons", ranges: [[0xe5fa, 0xe6bb]], license: "MIT; the Nerd Fonts icons MIT AND OFL-1.1", file: "seti-ui.txt, nerd-fonts.txt" },
  { name: "Devicons", ranges: [[0xe700, 0xe958]], license: "MIT", file: "devicons.txt" },
  { name: "Font Awesome", ranges: [[0xed00, 0xf2ff]], license: "OFL-1.1 AND CC-BY-4.0 AND MIT", file: "font-awesome.txt" },
  { name: "Octicons", ranges: [[0xf400, 0xf533]], license: "MIT", file: "octicons.txt" },
] satisfies { name: string; ranges: [number, number][]; license: string; file: string }[]

/** /licenses.txt */
export function licenses() {
  const items = bundled.map(notice)
  const nerd = `${site.repo}/blob/HEAD/fonts/OpenMonoNerd`
  return (
    [
      "THE SITE'S SCRIPTS",
      "",
      `The JavaScript and the data of ${site.origin.replace("https://", "")} include these open source`,
      "libraries. Each is under the license below, with its copyright notice.",
      "The fonts are under the SIL Open Font License 1.1:",
      site.license,
      "",
      ...items.map((item) => `- ${item.name} ${item.version} (${item.license})`),
      "",
      "",
      "THE ICONS",
      "",
      "The page draws icons from OpenMono Nerd, which has the icons of the Nerd Fonts",
      "patcher. They come from these icon sets, each under its own license:",
      "",
      ...iconSets.map((set) => `- ${set.name} (${set.license}): licenses/${set.file.replace(", ", ", licenses/")}`),
      "",
      "Each set's code points, copyright line and license text:",
      `${nerd}/NERD-FONTS.md`,
      `${site.repo}/tree/HEAD/fonts/OpenMonoNerd/licenses`,
      "",
      "",
      "THE LIBRARIES' LICENSES",
      ...items.flatMap((item) => ["", "", `${"=".repeat(80)}`, `${item.name} ${item.version}`, "=".repeat(80), "", item.text]),
    ].join("\n") + "\n"
  )
}
