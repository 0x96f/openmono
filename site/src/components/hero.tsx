import { createSignal, For, Show, type JSX } from "solid-js"
import { useI18n } from "~/components/i18n"
import { Copy } from "~/design/copy"
import { Glyphs } from "./glyphs"

// The metric lines, in font units (y down), and their notes.
export const metrics = [
  ["cap", -690, "metric.capHeight", "690"],
  ["x", -520, "metric.xHeight", "520"],
  ["base", 0, "metric.baseline", "0"],
  ["desc", 220, "metric.descender", "−220"],
] as const

/** The metric lines, across the window: inside an SVG whose units are the font's, y down. */
export function MetricLines() {
  return <For each={metrics}>{([key, y]) => <line class={key} x1="-20000" x2="40000" y1={y} y2={y} />}</For>
}

/** Each line's note, its name and its value in units, on its line at the end of the page (app.css, `.hero .notes`). */
export function MetricNotes() {
  const { t } = useI18n()
  return (
    <span class="notes" aria-hidden="true">
      <For each={metrics}>
        {([key, y, name, value]) => (
          <span data-line={key} style={{ top: `${((y + 760) / 1000) * 100}%` }}>
            <span data-slot="name">{t(name)} </span>
            {value}
          </span>
        )}
      </For>
    </span>
  )
}

/**
 * The family's name on its metric lines (cap height, x-height, baseline, descender), each line's note just after the
 * name, then the lead and the counts. Hovering the name draws its outlines and points over it (glyphs.tsx).
 */
export function Hero(props: { name: string; label?: string; about?: [JSX.Element, JSX.Element]; width: number; counts: [string, string][]; children: JSX.Element }) {
  const { t } = useI18n()
  // Read once: the columns are JSX built on each read of the prop, which would not match the server's HTML twice.
  const about = props.about
  const [load, setLoad] = createSignal(false)
  const [active, setActive] = createSignal<number>()
  const [hover, setHover] = createSignal(false)
  let name!: HTMLHeadingElement
  // The cell under the pointer, from its x in the name's font units (the name starts at -77, 600 units a cell).
  const point = (event: PointerEvent) => {
    const box = name.getBoundingClientRect()
    const cell = Math.floor((((event.clientX - box.left) / box.width) * props.width + 77) / 600)
    setActive(cell >= 0 && cell < props.name.length ? cell : undefined)
  }
  return (
    <section class="hero" aria-labelledby="name">
      {/* The whole band of the name, to the window's edges, turns the drawing on: not only the letters. */}
      <div
        class="name-band"
        data-design="hero-lines hero-size hero-align hero-notes hero-hover cell-marks comb-contours"
        onPointerEnter={(event) => {
          setLoad(true)
          setHover(true)
          point(event)
        }}
        onPointerMove={point}
        onPointerLeave={() => {
          setHover(false)
          setActive(undefined)
        }}
      >
        <h1 id="name" class="name" data-hover={hover() ? "" : undefined} ref={name}>
          <svg viewBox={`0 -760 ${props.width} 1000`} role="img" aria-label={props.label ?? props.name}>
            <MetricLines />
            <text x="-77" y="0" font-size="1000">
              {props.name}
            </text>
          </svg>
          <Glyphs family="openmono" width={props.width} load={load()} active={active()} />
          <MetricNotes />
        </h1>
      </div>
      <Show
        when={about}
        fallback={
          <div class="lead">
            <p>
              <Copy id="lead">{props.children}</Copy>
            </p>
          </div>
        }
      >
        <div class="lead about">
          <p>{about?.[0]}</p>
          <p>{about?.[1]}</p>
        </div>
      </Show>
      <Counts counts={props.counts} />
    </section>
  )
}

export function Counts(props: { counts: [string, string][] }) {
  return (
    <dl class="counts" data-design="counts">
      <For each={props.counts}>
        {([term, value]) => (
          <div>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        )}
      </For>
    </dl>
  )
}
