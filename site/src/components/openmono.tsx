import { createEffect, createSignal, For, onCleanup, onMount } from "solid-js"
import { Head, Page } from "~/components/page"
import { Hero } from "~/components/hero"
import { Faq } from "~/components/faq"
import { useI18n } from "~/components/i18n"
import { Pinned } from "~/components/pinned"
import { Examples } from "~/components/examples"
import { screensFor } from "~/components/screens"
import { Install } from "~/components/install"
import { WeightRows, WidthRows } from "~/components/rows"
import { Rich } from "~/components/rich"
import { alternates, kinky, ligatureGrid, scripts, symbols, weights, widths } from "~/content/facts"
import { questions } from "~/content/faq"
import { platforms, type Platform } from "~/content/install"
import { copy, samples } from "~/content/pages"
import { signs } from "~/content/ui"
import type { Id, Translate } from "~/i18n"

/**
 * The page, in the language of the route that draws it (routes/index.tsx for English, routes/[locale].tsx for the
 * others). Its English is in src/content; `t` gives each string in the page's language (src/i18n/source.ts), and
 * `fill` writes the numbers of the facts in that language's format.
 */
export function OpenMono() {
  const { t, fill } = useI18n()
  const page = copy.openmono
  const counts = (Object.keys(page.counts) as (keyof typeof page.counts)[]).map(
    (name): [string, string] => [t(`count.${name}`), fill(page.counts[name][1])],
  )
  // The Install rows: macOS, Windows and Linux are names; the other rows' titles and every step are translated.
  const named = ["web", "editor", "terminal"]
  const rows = Object.entries(platforms.openmono).map(
    ([row, platform]): Platform => ({
      name: named.includes(row) ? t(`install.${row}.name` as Id) : platform.name,
      steps: Object.entries(platform.steps).map(([step, value]) => ({ ...value, text: t(`install.${row}.${step}` as Id) })),
    }),
  )
  // Built once: the screens' words in the page's language (content/screens.ts).
  const inUse = screensFor(t).openmono
  const lines = Object.keys(samples.weights.sample) as (keyof typeof samples.weights.sample)[]
  const asked = (Object.keys(questions.openmono) as (keyof typeof questions.openmono)[]).map(
    (name): [string, string] => [t(`faq.${name}.question`), t(`faq.${name}.answer`)],
  )
  return (
    <Page family="openmono">
      <Hero
        name="OpenMono"
        width={4646}
        counts={counts}
        about={[<Rich text={t("hero.about1")} />, <Rich text={t("hero.about2")} />]}
      >
        {fill(page.lead)}
      </Hero>

      <section aria-labelledby="weights">
        <Head id="weights" title={t("weights.title")}>
          {t("weights.text")}
        </Head>
        {/* One line for each weight, and a shorter one for phones: each language's own (content/pages.ts). */}
        <WeightRows texts={lines.map((line) => t(`weights.sample.${line}`))} short={lines.map((line) => t(`weights.short.${line}`))} />
      </section>

      <section aria-labelledby="widths">
        <Head id="widths" title={t("widths.title")}>
          {t("widths.text")}
        </Head>
        <WidthRows text={t("widths.sample")} short={t("widths.short")} />
      </section>

      <Ligatures />
      <Alternates />
      <Letters />
      <Characters />
      <Examples id="in-use" title={t("inUse.title")} screens={inUse} />
      <Families />
      <Tester />

      <Install id="install" title={t("install.title")} platforms={rows} />

      <Faq questions={asked} />
    </Page>
  )
}

function Ligatures() {
  const { t } = useI18n()
  return (
    <section aria-labelledby="ligatures">
      <Head id="ligatures" title={t("ligatures.title")}>
        {t("ligatures.text")}
      </Head>
      <div class="panel">
        <div class="cells ligatures">
          <For each={ligatureGrid}>
            {(ligature) => <span>{ligature}</span>}
          </For>
        </div>
      </div>
    </section>
  )
}

function Alternates() {
  const { t } = useI18n()
  return (
    <section aria-labelledby="alternates">
      <Head id="alternates" title={t("alternates.title")}>
        {t("alternates.text")}
      </Head>
      <div class="alternates">
        <For each={alternates}>
          {([feature, letter]) => (
            <div>
              <span data-slot="feature">{feature}</span>
              <p data-slot="letters">
                <b style={{ "font-feature-settings": `"${feature}" 1` }}>{letter}</b>
                <span data-slot="default" title={t("alternates.default")}>
                  {letter}
                </span>
              </p>
              <span data-slot="name">{t(`alternates.${feature}`)}</span>
            </div>
          )}
        </For>
      </div>
    </section>
  )
}

/**
 * The basic set, large: hovering a letter shows it in the preview, with its name and code point. Clicking one (or
 * Enter or Space on it) pins it: the preview draws it as the hero draws the name (pinned.tsx), and hovering others
 * leaves it until another click. Clicking it again, or Escape, unpins it.
 */
function Letters() {
  const { t } = useI18n()
  const glyphName = (glyph: string) => nameOf(glyph, t)
  const [hovered, setHovered] = createSignal("A")
  const [pinned, setPinned] = createSignal<string>()
  const current = () => pinned() ?? hovered()
  const glyphOf = (event: Event) => (event.target as HTMLElement).closest<HTMLElement>("[data-glyph]")?.dataset.glyph
  const show = (event: Event) => {
    const glyph = glyphOf(event)
    if (glyph) setHovered(glyph)
  }
  const pin = (glyph: string) => setPinned(pinned() === glyph ? undefined : glyph)
  // Escape unpins from anywhere on the page.
  onMount(() => {
    const escape = (event: KeyboardEvent) => event.key === "Escape" && pinned() && setPinned(undefined)
    document.addEventListener("keydown", escape)
    onCleanup(() => document.removeEventListener("keydown", escape))
  })
  const key = (event: KeyboardEvent) => {
    const glyph = glyphOf(event)
    if (!glyph || (event.key !== "Enter" && event.key !== " ")) return
    event.preventDefault()
    pin(glyph)
  }
  return (
    <section aria-labelledby="letters">
      <Head id="letters" title={t("letters.title")}>
        {t("letters.text")}
      </Head>
      <div class="panel letters-panel">
        <div class="preview">
          {/* One cell, 600 units wide, on the cap, x-height, baseline and descender lines, as in the hero. */}
          <div class="stage" data-pinned={pinned() ? "" : undefined}>
            <svg viewBox="-150 -900 900 1250" aria-hidden="true">
              <For each={previewLines}>{(line) => <line x1="-3000" x2="3600" y1={line.y} y2={line.y} />}</For>
              <text x="0" y="0" font-size="1000">
                {current()}
              </text>
            </svg>
            <Pinned glyph={pinned()} viewBox="-150 -900 900 1250" />
            {/* The lines' notes, as in the hero: placed by the line's height in the viewBox (900 above the baseline,
                1250 tall), which is how the SVG scales, since the stage is always wider than the cell. */}
            <span class="notes" aria-hidden="true">
              <For each={previewLines}>
                {(line) => (
                  <span style={{ top: `${((line.y + 900) / 1250) * 100}%` }}>
                    <span data-slot="name">{t(line.name)}</span> {line.value}
                  </span>
                )}
              </For>
            </span>
          </div>
          <span>{glyphName(current())}</span>
          <span>{codePoint(current())}</span>
        </div>
        <div
          class="cells letter-grid"
          onPointerOver={show}
          onFocusIn={show}
          onClick={(event) => {
            const glyph = glyphOf(event)
            if (glyph) pin(glyph)
          }}
          onKeyDown={key}
        >
          <For each={basic}>
            {(glyph) => (
              <span
                data-glyph={glyph}
                role="button"
                tabindex="0"
                aria-label={glyphName(glyph)}
                aria-pressed={pinned() === glyph ? "true" : "false"}
                aria-current={current() === glyph ? "true" : undefined}
              >
                {glyph}
              </span>
            )}
          </For>
        </div>
      </div>
    </section>
  )
}

function Characters() {
  const { t } = useI18n()
  return (
    <section aria-labelledby="characters">
      <Head id="characters" title={t("characters.title")}>
        {t("characters.text")}
      </Head>
      <div class="panel characters">
        <div class="rows">
          <For each={scripts}>
            {([name, sample, short]) => (
              <div class="row">
                <span>{t(`script.${name.toLowerCase()}` as Id)}</span>
                <p>
                  <span data-slot="long">{sample}</span>
                  {short && <span data-slot="short">{short}</span>}
                </p>
              </div>
            )}
          </For>
        </div>
        <div class="cells symbols" data-design="symbols">
          <For each={symbols.flatMap(([, glyphs]) => [...glyphs]).slice(0, -1)}>
            {(glyph) => <span title={codePoint(glyph)}>{glyph}</span>}
          </For>
          {/* The last cell is OpenCode's logo, drawn as tall as a capital, until the fonts carry it. */}
          <span role="img" aria-label={t("characters.logo")} title={t("characters.logo")}>
            <svg viewBox="0 0 240 300" aria-hidden="true">
              <path d="M180 240H60V120H180V240Z" fill-opacity="0.24" />
              <path d="M180 60H60V240H180V60ZM240 300H0V0H240V300Z" />
            </svg>
          </span>
        </div>
      </div>
    </section>
  )
}

/**
 * Nerd and Kinky as one section each, side by side, set in their own families (one small font file each, app.css).
 */
function Families() {
  const { t } = useI18n()
  return (
    <div class="family-row">
      <section class="family-section" aria-labelledby="nerd">
        <Head id="nerd" title="OpenMono Nerd">
          {t("nerd.text")}
        </Head>
        <div class="panel" style={{ "font-family": '"OpenMono Nerd Sample", var(--mono)' }}>
          <div class="cells icons" aria-hidden="true">
            <For each={nerdIcons}>{(icon) => <span>{icon}</span>}</For>
          </div>
        </div>
      </section>
      <section class="family-section" aria-labelledby="kinky">
        <Head id="kinky" title="OpenMono Kinky">
          {t("kinky.text")}
        </Head>
        <div class="panel" style={{ "font-family": '"OpenMono Kinky Sample", var(--mono)' }}>
          <div class="cells kinky-letters">
            <For each={kinky.letters}>
              {(letter) => (
                <span>
                  <span class="was">{letter}</span>
                  {letter}
                </span>
              )}
            </For>
            {/* Eleven letters; the twelfth cell is blank, to finish the grid. */}
            <span aria-hidden="true" />
          </div>
        </div>
      </section>
    </div>
  )
}

// The grid's set: the ones the Nerd page shows (Powerline, git, folders and files, languages, systems, status), then more
// (script/fonts.py keeps the icons the pages draw).
const nerdIcons = [
  ...["\u{e0a0}", "\u{e725}", "\u{e729}", "\u{e727}", "\u{e726}", "\u{e702}", "\u{f09b}", "\u{f440}"],
  ...["\u{f07b}", "\u{f07c}", "\u{f15b}", "\u{e628}", "\u{e627}", "\u{e60b}", "\u{e609}", "\u{e73c}"],
  ...["\u{e7a8}", "\u{e7b0}", "\u{f179}", "\u{f17c}", "\u{f17a}", "\u{f120}", "\u{f489}", "\u{f1c0}"],
  ...["\u{f233}", "\u{f0c2}", "\u{f0e7}", "\u{f240}", "\u{f1eb}", "\u{f017}", "\u{f013}", "\u{f023}"],
  ...["\u{f00c}", "\u{f00d}", "\u{f071}", "\u{f004}", "\u{f02b}", "\u{f0c7}", "\u{e0c0}", "\u{e0a2}"],
  ...["\u{f121}", "\u{f126}", "\u{f487}", "\u{f188}", "\u{f135}", "\u{f0ac}", "\u{f0ad}", "\u{f1b2}"],
  // Interface, devices, files and languages.
  ...["\u{f015}", "\u{f002}", "\u{f005}", "\u{f007}", "\u{f019}", "\u{f093}", "\u{f021}", "\u{f01c}"],
  ...["\u{f030}", "\u{f03e}", "\u{f040}", "\u{f044}", "\u{f04b}", "\u{f04c}", "\u{f04d}", "\u{f05a}"],
  ...["\u{f06e}", "\u{f073}", "\u{f075}", "\u{f084}", "\u{f085}", "\u{f08e}", "\u{f0a0}", "\u{f0c1}"],
  ...["\u{f0c5}", "\u{f0ca}", "\u{f0e0}", "\u{f0eb}", "\u{f0f3}", "\u{f108}", "\u{f109}", "\u{f10b}"],
  ...["\u{f11c}", "\u{f124}", "\u{f12e}", "\u{f13b}", "\u{f13c}", "\u{f15c}", "\u{f1c9}", "\u{f1e6}"],
  ...["\u{f1f8}", "\u{f201}", "\u{e718}", "\u{e781}", "\u{e7ba}", "\u{e738}", "\u{e61e}", "\u{e61d}"],
  ...["\u{f09e}", "\u{f0ed}", "\u{f0ee}", "\u{f0b0}", "\u{f0ce}", "\u{f0e8}", "\u{f1fc}", "\u{f1de}"],
  ...["\u{f2db}", "\u{f0c9}", "\u{f0ae}", "\u{f024}"],
]

function Tester() {
  const { t } = useI18n()
  // Two lines, set by the line break (the sample is pre-wrap).
  const initial = t("try.text")
  const [text, setText] = createSignal(initial)
  const [weight, setWeight] = createSignal(400)
  const [width, setWidth] = createSignal(0)
  const name = () => weights.find((item) => item[1] === weight())?.[0]
  // What the sample is set in. Each style is its own font file, so the sample keeps its style until the next one
  // has loaded: otherwise the line falls back to another font for a moment, rewraps, and the page below it jumps.
  const [shown, setShown] = createSignal({ weight: 400, stretch: "100%" })
  let sample!: HTMLDivElement
  // The font shorthand takes a width only as a keyword, not a percentage.
  const keyword: Record<string, string> = {
    "100%": "normal",
    "87.5%": "semi-condensed",
    "75%": "condensed",
    "62.5%": "extra-condensed",
    "50%": "ultra-condensed",
  }
  const face = (value: number, stretch: string) => `${value} ${keyword[stretch] ?? "normal"} 1em "${sampleFamily()}"`
  const sampleFamily = () => getComputedStyle(sample).fontFamily.split(",")[0]!.trim().replace(/^["']|["']$/g, "")
  createEffect(() => {
    const next = { weight: weight(), stretch: widths[width()]?.[1] ?? "100%" }
    if (!sample || !document.fonts) return setShown(next)
    const text = sample.textContent ?? ""
    void document.fonts.load(face(next.weight, next.stretch), text).then(
      // Only the latest choice applies, if the slider has moved on since.
      () => next.weight === weight() && next.stretch === widths[width()]?.[1] && setShown(next),
      () => setShown(next),
    )
  })
  // The styles next to the current one load ahead, so a drag stays in step.
  const warm = () => {
    if (!document.fonts) return
    const text = sample.textContent ?? ""
    for (const [, value] of weights) void document.fonts.load(face(value, widths[width()]?.[1] ?? "100%"), text)
    for (const [, stretch] of widths) void document.fonts.load(face(weight(), stretch), text)
  }
  return (
    <section class="try" aria-labelledby="try">
      {/* The title on the left, the two settings on the right, on one line. */}
      <div class="try-head">
        <Head id="try" title={t("try.title")} />
        <div class="dials" onPointerEnter={warm} onFocusIn={warm}>
          <label class="dial">
            <span data-slot="name">{t("try.weight")}</span>
            <span data-slot="value" style={{ "font-weight": weight() }}>
              {weight()}
            </span>
            <span data-slot="sub">{name()}</span>
            <input
              type="range"
              name="weight"
              min="100"
              max="900"
              step="100"
              value={weight()}
              aria-valuetext={`${name()} ${weight()}`}
              style={{ "--fill": `${((weight() - 100) / 800) * 100}%` }}
              onInput={(event) => setWeight(Number(event.currentTarget.value))}
            />
          </label>
          <label class="dial">
            <span data-slot="name">{t("try.width")}</span>
            <span data-slot="value" style={{ "font-stretch": widths[width()]?.[1] }}>
              {widths[width()]?.[1]}
            </span>
            <span data-slot="sub">{widths[width()]?.[0]}</span>
            <input
              type="range"
              name="width"
              min="0"
              max="4"
              step="1"
              value={width()}
              aria-valuetext={widths[width()]?.[0]}
              style={{ "--fill": `${(width() / 4) * 100}%` }}
              onInput={(event) => setWidth(Number(event.currentTarget.value))}
            />
          </label>
        </div>
      </div>
      <div class="tester">
        {/* The same text at the widest width, out of sight under the sample: it takes the most lines, so it holds
            the panel's height while the sliders move. */}
        <div class="sample" data-slot="sizer" aria-hidden="true">
          {text()}
        </div>
        <div
          ref={sample}
          class="sample"
          contenteditable="plaintext-only"
          spellcheck={false}
          aria-label={t("try.sample")}
          style={{ "font-weight": shown().weight, "font-stretch": shown().stretch }}
          onInput={(event) => setText(event.currentTarget.innerText)}
        >
          {initial}
        </div>
      </div>
    </section>
  )
}

const codePoint = (glyph: string) => `U+${glyph.codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0")}`

// What the Letters grid calls a character, in the page's language.
const nameOf = (glyph: string, t: Translate) => {
  if (/[A-Z]/.test(glyph)) return t("glyph.capital", { letter: glyph })
  if (/[a-z]/.test(glyph)) return t("glyph.small", { letter: glyph })
  if (/[0-9]/.test(glyph)) return t(`glyph.digit${glyph}` as Id)
  const sign = signNames.get(glyph)
  return sign ? t(`glyph.${sign}`) : glyph
}

const previewLines = [
  { y: -690, name: "metric.capHeight", value: "690" },
  { y: -520, name: "metric.xHeight", value: "520" },
  { y: 0, name: "metric.baseline", value: "0" },
  { y: 220, name: "metric.descender", value: "−220" },
] as const

// Each sign's name in src/content/ui.ts, by its character.
const signNames = new Map((Object.keys(signs) as (keyof typeof signs)[]).map((name) => [signs[name][0], name]))

const basic = [
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  ..."abcdefghijklmnopqrstuvwxyz",
  ..."0123456789",
  ...signNames.keys(),
]
