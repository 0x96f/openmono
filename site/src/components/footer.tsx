import { For, Show } from "solid-js"
import { useI18n } from "~/components/i18n"
import { LanguagePicker } from "~/components/language-picker"
import { Rich } from "~/components/rich"
import { ViewControls } from "~/components/view-controls"
import type { Translate } from "~/i18n"
import { families, type Family } from "~/lib/families"
import { route, type Locale } from "~/lib/language"

const site = "https://opencode.ai"
const license = "https://github.com/anomalyco/openmono/blob/HEAD/OFL.txt"
const github = "https://github.com/anomalyco/opencode"

type Link = { label: string; href: string; external?: boolean; current?: boolean }

// opencode.ai's footer columns (services/site/src/component/site/links.ts), after an OpenMono column of our own.
// Names (OpenMono, GitHub, Desktop, Console, Discord) are the same in every language; the other labels are
// translated (src/content/ui.ts).
// `current`: the footer is on the page itself, so its OpenMono link is the page it is on.
const columns = (t: Translate, locale: Locale, current: boolean): { title: string; links: Link[] }[] => [
  {
    title: "OpenMono",
    links: [
      { label: families.openmono.name, href: route(locale), current },
      { label: "GitHub", href: "https://github.com/anomalyco/openmono", external: true },
      { label: t("footer.license"), href: license, external: true },
    ],
  },
  {
    title: "OpenCode",
    links: [
      ...["Desktop", "Terminal", "Mobile", "SDK"].map((name) => ({ label: name, href: `${site}/${name.toLowerCase()}` })),
      // The Console pages, at the paths opencode.ai's own nav uses (links.ts there).
      { label: "Console", href: `${site}/console` },
      { label: t("footer.models"), href: `${site}/console/models` },
      { label: t("footer.subscriptions"), href: `${site}/console/go` },
      { label: t("footer.enterprise"), href: `${site}/console/enterprise` },
    ],
  },
  {
    title: t("footer.resources"),
    links: [
      { label: t("footer.docs"), href: `${site}/docs` },
      { label: t("footer.changelog"), href: `${site}/changelog` },
      { label: t("footer.data"), href: `${site}/data` },
      { label: t("footer.download"), href: `${site}/product` },
      { label: t("footer.press"), href: `${site}/press` },
      { label: t("footer.brand"), href: `${site}/brand` },
    ],
  },
  {
    title: t("footer.community"),
    links: [
      { label: "GitHub", href: github, external: true },
      { label: t("footer.releases"), href: `${github}/releases`, external: true },
      { label: t("footer.contributing"), href: `${github}/blob/dev/CONTRIBUTING.md`, external: true },
      { label: t("footer.security"), href: `${github}/blob/dev/SECURITY.md`, external: true },
      { label: "Discord", href: "https://discord.gg/opencode", external: true },
      { label: "X", href: "https://x.com/opencode", external: true },
    ],
  },
  {
    title: t("footer.more"),
    links: [
      { label: "Browse", href: `${site}/product/browse` },
      { label: "Hex", href: "https://anoma.ly/hex", external: true },
      { label: "OpenTunnel", href: "https://opentunnel.xyz", external: true },
    ],
  },
]

// opencode.ai's list footer (its default): its secondary links, with Discord as "Community".
const secondary = (t: Translate): Link[] => [
  { label: t("footer.community"), href: "https://discord.gg/opencode", external: true },
  { label: t("footer.changelog"), href: `${site}/changelog` },
  { label: t("footer.press"), href: `${site}/press` },
  { label: t("footer.brand"), href: `${site}/brand` },
  { label: t("footer.legal"), href: `${site}/legal` },
  { label: t("footer.status"), href: "https://status.opencode.ai", external: true },
]

/**
 * The footer, after opencode.ai's (services/site/src/component/site/site.tsx, site-footer): its link columns with
 * an OpenMono column first, then Anomaly's copyright over its signature and one sentence, the family's licence. Design mode's "Footer" setting switches to
 * opencode.ai's list layout with a wordmark in the family's font, or the sentence alone (design.css). Every layout
 * is in the HTML; the setting shows one.
 *
 * The page for an address the site does not have (not-found.tsx) has the same footer, `missing`: there the OpenMono
 * link is not the page it is on, and there is no Markdown of the page to switch to. Its list of languages goes to
 * each language's page, as everywhere: an unknown address has no twin in another language.
 */
export function Footer(props: { family: Family; missing?: boolean }) {
  const { t, locale } = useI18n()
  return (
    <footer data-design="footer">
      <nav data-slot="columns" aria-label={t("footer.label")}>
        <For each={columns(t, locale, !props.missing)}>
          {(column, index) => (
            <div data-slot="column">
              <h2>{column.title}</h2>
              <ul>
                <For each={column.links}>{(link) => <li>{anchor(link)}</li>}</For>
                {/* Under License, in the OpenMono column: the page's language, and the list of the others. */}
                <Show when={index() === 0}>
                  <li data-slot="language">
                    <LanguagePicker />
                  </li>
                  {/* Under the language: the theme, and the page as Markdown. */}
                  <li data-slot="controls">
                    <ViewControls markdown={!props.missing} />
                  </li>
                </Show>
              </ul>
            </div>
          )}
        </For>
      </nav>
      <div data-slot="list">
        <ul>
          <For each={secondary(t)}>{(link) => <li>{anchor(link)}</li>}</For>
        </ul>
        <p data-slot="wordmark" aria-hidden="true" style={{ "--chars": families[props.family].name.length }}>
          {families[props.family].name}
        </p>
      </div>
      <div data-slot="bottom">
        <p data-slot="copyright">
          <span data-slot="signature" aria-hidden="true" />
          <span>
            ©{new Date().getFullYear()} <a href="https://anoma.ly">Anomaly</a> · {t("footer.rights")}
          </span>
        </p>
        <p data-slot="sentence">
          <Rich text={t("footer.free", { license })} external />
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
