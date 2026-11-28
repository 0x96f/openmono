import { Title } from "@solidjs/meta"
import { For } from "solid-js"
import { createStore } from "solid-js/store"
import { getRequestEvent, isServer } from "solid-js/web"
import { Footer } from "~/components/footer"
import { MetricLines, MetricNotes, metrics } from "~/components/hero"
import { useI18n } from "~/components/i18n"
import { Top } from "~/components/top"
import { route } from "~/lib/language"
import outlines from "~/lib/outlines/missing.json"

// The three characters, each in a cell of 600 units, as the hero sets its name.
const digits = ["4", "0", "4"] as const
const cell = 600

/** Zero-length strokes at each point ([x, y, ...]), which the page draws with square or round caps (glyphs.tsx). */
const dots = (points: number[]) =>
  Array.from({ length: points.length / 2 }, (_, index) => `M${points[index * 2]} ${points[index * 2 + 1]}h0`).join("")

/**
 * Any address but the page's own: a 404. One line says so and gives the way to the page in the address's language,
 * as two short sentences; under it the number is three missing characters, the empty box a font draws for a
 * character it does not have, standing on the hero's metric lines in the page's centre. The line and the boxes start
 * a little under the top bar, and the site's footer follows the first screen.
 *
 * Pointing at a box, moving to it with the keyboard or touching it draws its digit inside, in the blue of the
 * hero's type-design view: each contour's outline runs round from its start, then its fill and its points come in
 * (app.css, `.missing`). A digit that is drawn stays, until the page is left: the three are revealed one by one.
 * Each box is a button that is pressed once its digit shows. The digits' outlines are in the page
 * (script/outlines.py).
 *
 * The build writes this page once for each language (vite.config.ts, routes/[...404].tsx).
 */
export function NotFound() {
  const { t, locale } = useI18n()
  // The build's own requests write the page as 404.html, which it does only for an answer of 200. Every other
  // request for an address the site does not have is answered 404.
  if (isServer) {
    const event = getRequestEvent()
    if (event && !event.request.headers.has("x-nitro-prerender")) event.response.status = 404
  }
  // The longest of the notes that a box could run into, in cells: those on the cap line, the x-height and the
  // baseline, in the page's language (the descender's is under the boxes). The drawing leaves them room (app.css).
  const noteCells = Math.max(...metrics.slice(0, 3).map(([, , name, value]) => t(name).length + 1 + value.length))
  const [drawn, setDrawn] = createStore<boolean[]>(digits.map(() => false))
  // One screen pixel in the drawing's units, so the outline is the hero's 1.25px at every size.
  const measure = (stage: SVGSVGElement) => {
    if (isServer) return
    new ResizeObserver(() => stage.style.setProperty("--px", String((digits.length * cell) / stage.getBoundingClientRect().width))).observe(stage)
  }
  return (
    <>
      <Title>{`${t("notFound.title")} · OpenMono`}</Title>
      <a class="skip" href="#content">
        {t("skip")}
      </a>
      <Top family="openmono" />
      <main id="content" tabindex="-1">
        <section class="hero missing" aria-labelledby="not-found">
          <div class="missing-line">
            <h1 id="not-found">{t("notFound.title")}.</h1>
            <p>
              <a href={route(locale)}>{t("notFound.home")}</a>.
            </p>
          </div>
          <div class="name" style={{ "--note-cells": noteCells }}>
            <svg ref={measure} viewBox={`0 -760 ${digits.length * cell} 1000`} role="group" aria-label={digits.join("")}>
              <MetricLines />
              <For each={digits}>
                {(digit, index) => {
                  const reveal = () => setDrawn(index(), true)
                  return (
                    <g
                      class="tofu"
                      role="button"
                      tabindex="0"
                      aria-label={digit}
                      aria-pressed={drawn[index()] ? "true" : "false"}
                      data-on={drawn[index()] ? "" : undefined}
                      transform={`translate(${index() * cell} 0)`}
                      onPointerEnter={reveal}
                      onPointerDown={reveal}
                      onFocus={reveal}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return
                        event.preventDefault()
                        reveal()
                      }}
                    >
                      {/* The box: a cell wide less the side bearings, from the baseline to the cap height. */}
                      <rect data-slot="box" x="77" y="-690" width="446" height="690" />
                      <g class="glyph-view">
                        <path data-slot="fill" d={outlines[digit].contours.join("")} />
                        {/* One path for each contour, each 1 long to its dashes, so every contour draws over the same time. */}
                        <g data-layer="outline">
                          <For each={outlines[digit].contours}>{(contour) => <path d={contour} pathLength="1" />}</For>
                        </g>
                        <g data-layer="points">
                          <path data-slot="off" d={dots(outlines[digit].off)} />
                          <path data-slot="off-hole" d={dots(outlines[digit].off)} />
                          <path data-slot="on" d={dots(outlines[digit].on)} />
                        </g>
                      </g>
                      {/* The whole cell, from above the cap line to the descender, takes the pointer. */}
                      <rect data-slot="hit" x="0" y="-760" width={cell} height="1000" />
                    </g>
                  )
                }}
              </For>
            </svg>
            <MetricNotes />
          </div>
        </section>
      </main>
      <Footer family="openmono" missing />
    </>
  )
}
