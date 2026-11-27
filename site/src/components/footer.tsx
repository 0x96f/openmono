import { For, Show } from "solid-js"
import { families, type Family } from "~/lib/families"

const site = "https://opencode.ai"
const license = "https://github.com/anomalyco/openmono/blob/main/OFL.txt"
const github = "https://github.com/anomalyco/opencode"

type Link = { label: string; href: string; external?: boolean; current?: boolean }

// opencode.ai's footer columns (services/site/src/component/site/links.ts), after an OpenMono column of our own.
const columns: { title: string; links: Link[] }[] = [
  {
    title: "OpenMono",
    links: [
      { label: families.openmono.name, href: "/", current: true },
      { label: "GitHub", href: "https://github.com/anomalyco/openmono", external: true },
      { label: "License", href: license, external: true },
    ],
  },
  {
    title: "OpenCode",
    links: [
      ...["Desktop", "Terminal", "Mobile", "SDK"].map((name) => ({ label: name, href: `${site}/${name.toLowerCase()}` })),
      // The Console pages, at the paths opencode.ai's own nav uses (links.ts there).
      { label: "Console", href: `${site}/console` },
      { label: "Models", href: `${site}/console/models` },
      { label: "Subscriptions", href: `${site}/console/go` },
      { label: "Enterprise", href: `${site}/console/enterprise` },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Docs", href: `${site}/docs` },
      { label: "Changelog", href: `${site}/changelog` },
      { label: "Data", href: `${site}/data` },
      { label: "Download", href: `${site}/product` },
      { label: "Press", href: `${site}/press` },
      { label: "Brand", href: `${site}/brand` },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "GitHub", href: github, external: true },
      { label: "Releases", href: `${github}/releases`, external: true },
      { label: "Contributing", href: `${github}/blob/dev/CONTRIBUTING.md`, external: true },
      { label: "Security", href: `${github}/blob/dev/SECURITY.md`, external: true },
      { label: "Discord", href: "https://discord.gg/opencode", external: true },
      { label: "X", href: "https://x.com/opencode", external: true },
    ],
  },
  {
    title: "More open source",
    links: [
      { label: "Browse", href: `${site}/product/browse` },
      { label: "Hex", href: "https://anoma.ly/hex", external: true },
      { label: "OpenTunnel", href: "https://opentunnel.xyz", external: true },
    ],
  },
]

// opencode.ai's list footer (its default): its secondary links, with Discord as "Community".
const secondary: Link[] = [
  { label: "Community", href: "https://discord.gg/opencode", external: true },
  { label: "Changelog", href: `${site}/changelog` },
  { label: "Press", href: `${site}/press` },
  { label: "Brand", href: `${site}/brand` },
  { label: "Legal", href: `${site}/legal` },
  { label: "Status", href: "https://status.opencode.ai", external: true },
]

/**
 * The footer, after opencode.ai's (services/site/src/component/site/site.tsx, site-footer): its link columns with
 * an OpenMono column first, then Anomaly's copyright over its signature and one sentence, the family's licence. Design mode's "Footer" setting switches to
 * opencode.ai's list layout with a wordmark in the family's font, or the sentence alone (design.css). Every layout
 * is in the HTML; the setting shows one.
 */
export function Footer(props: { family: Family }) {
  return (
    <footer data-design="footer">
      <nav data-slot="columns" aria-label="Footer">
        <For each={columns}>
          {(column) => (
            <div data-slot="column">
              <h2>{column.title}</h2>
              <ul>
                <For each={column.links}>{(link) => <li>{anchor(link)}</li>}</For>
              </ul>
            </div>
          )}
        </For>
      </nav>
      <div data-slot="list">
        <ul>
          <For each={secondary}>{(link) => <li>{anchor(link)}</li>}</For>
        </ul>
        <p data-slot="wordmark" aria-hidden="true" style={{ "--chars": families[props.family].name.length }}>
          {families[props.family].name}
        </p>
      </div>
      <div data-slot="bottom">
        <p data-slot="copyright">
          <span data-slot="signature" aria-hidden="true" />
          <span>
            ©{new Date().getFullYear()} <a href="https://anoma.ly">Anomaly</a> · All rights reserved
          </span>
        </p>
        <p data-slot="sentence">
          {families[props.family].name} is free under the{" "}
          <a href={license} target="_blank" rel="noopener">
            SIL Open Font License 1.1
          </a>
        </p>
      </div>
    </footer>
  )
}

function anchor(link: Link) {
  return (
    <a
      href={link.href}
      target={link.external ? "_blank" : undefined}
      rel={link.external ? "noopener" : undefined}
      aria-current={link.current ? "page" : undefined}
    >
      {link.label}
      <Show when={link.external}>
        <svg data-slot="external" width="6" height="6" viewBox="0 0 6 6" fill="none" aria-hidden="true">
          <path d="M0 0.5H5.5V6M5.5 0.5L0.25 5.75" stroke="currentColor" />
        </svg>
      </Show>
    </a>
  )
}
