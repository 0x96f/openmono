import { createEffect, createSignal, For, Index, onCleanup, Show } from "solid-js"
import { settingValue } from "~/design/state"
import type { Family } from "~/lib/families"

export type Comb = { closed: boolean; outer: boolean; teeth: number[] }
type Outlines = {
  cells: number[]
  outline: string
  on: string
  off: string
  handles: string
  combs: Comb[][]
}

// From script/outlines.py: each family's name in Regular, in the hero's font units. Each file is its own chunk.
const files = import.meta.glob<Outlines>("../lib/outlines/*.json", { import: "default" })

// The metric lines the cell marks sit on, in font units (y down): the cap line and the descender.
export const lines = [-690, 220]

/**
 * The hero's type-design view, after Punch: the outlines, marks at the corners of the cells, the points and
 * handles, and the curvature combs of the letter under the pointer, over the name. It fades in while the pointer is
 * on the name (app.css); its outlines load when `load` first turns true, on the first hover. `active` is the cell
 * under the pointer: its combs grow out from the middle of each curve while the last letter's retract (`animate`, below).
 * Design mode's "Hero hover", "Cell marks", "Comb colour" and "Comb contours" settings pick the layers, the colour
 * and whether the counters get combs too (design.css).
 */
export function Glyphs(props: { family: Family; width: number; load: boolean; active?: number }) {
  // A plain signal, not a resource: a resource would suspend the page's root boundary while the file loads.
  const [data, setData] = createSignal<Awaited<ReturnType<NonNullable<(typeof files)[string]>>>>()
  createEffect(() => {
    if (!props.load || data()) return
    files[`../lib/outlines/${props.family}.json`]?.().then(setData)
  })
  return (
    <Show when={data()}>
      {(glyphs) => {
        const edges = () => glyphs().cells.reduce((list, advance) => [...list, list[list.length - 1]! + advance], [-77])
        const letters: Letter[] = []
        // After the letters below have registered, on the first run too.
        createEffect(() => {
          const all = settingValue("hero-hover") === "combs"
          const active = props.active
          queueMicrotask(() => animate(letters, (index) => all || active === index))
        })
        onCleanup(() => cancelAnimationFrame(frame))
        return (
          <svg class="glyph-view" viewBox={`0 -760 ${props.width} 1000`} aria-hidden="true">
            <g data-layer="cells">
              <Index each={glyphs().cells}>
                {(advance, index) => (
                  <rect
                    x={edges()[index]}
                    y={lines[0]}
                    width={advance()}
                    height={lines[1]! - lines[0]!}
                    data-active={props.active === index ? "" : undefined}
                  />
                )}
              </Index>
              <path data-slot="crosshairs" d={crosshairs(edges())} />
              <path data-slot="brackets" d={brackets(edges())} />
            </g>
            <path data-layer="outline" d={glyphs().outline} />
            <g data-layer="combs">
              <Index each={glyphs().combs}>
                {(runs, index) => <LetterCombs runs={runs()} ref={(letter) => (letters[index] = letter)} />}
              </Index>
            </g>
            <g data-layer="points">
              <path data-slot="handles" d={glyphs().handles} />
              <path data-slot="off" d={glyphs().off} />
              <path data-slot="off-hole" d={glyphs().off} />
              <path data-slot="on" d={glyphs().on} />
            </g>
          </svg>
        )
      }}
    </Show>
  )
}

/** A crosshair where each cell edge meets the cap line and the descender. */
export const crosshairs = (edges: number[]) =>
  edges.flatMap((x) => lines.map((y) => `M${x - 18} ${y}h36M${x} ${y - 18}v36`)).join("")

/** An L at each corner of each cell, between the cap line and the descender, a little inside the cell. */
export const brackets = (edges: number[]) =>
  edges
    .slice(0, -1)
    .map((left, index) => {
      const right = edges[index + 1]! - 16
      const x = left + 16
      const [top, bottom] = [lines[0]! + 16, lines[1]! - 16]
      return `M${x} ${top + 44}V${top}h44M${right - 44} ${top}H${right}v44M${right} ${bottom - 44}V${bottom}h-44M${x + 44} ${bottom}H${x}v-44`
    })
    .join("")

type Run = { closed: boolean; outer: boolean; teeth: number[]; lines: SVGLineElement[]; tips: SVGPathElement; fill: SVGPathElement }
export type Letter = {
  runs: Run[]
  // Each tooth's grown share, 0 to 1, run after run; where each started its current move, and when it started.
  value: Float64Array
  from: Float64Array
  target: number
  start: number
}

/** One letter's combs, drawn by `animate`: for each run, the fill, the teeth and the line along their tips. */
export function LetterCombs(props: { runs: Comb[]; ref: (letter: Letter) => void }) {
  const runs = props.runs.map((comb) => ({ ...comb, lines: [] as SVGLineElement[] })) as Run[]
  const count = runs.reduce((sum, run) => sum + run.teeth.length / 4, 0)
  props.ref({ runs, value: new Float64Array(count), from: new Float64Array(count), target: 0, start: 0 })
  return (
    <g data-slot="comb">
      <For each={runs}>
        {(run) => (
          <g data-counter={run.outer ? undefined : ""}>
            <path data-slot="fill" ref={(element) => (run.fill = element)} fill-rule="evenodd" />
            <For each={Array.from({ length: run.teeth.length / 4 }, (_, index) => index)}>
              {(index) => (
                <line
                  ref={(element) => (run.lines[index] = element)}
                  x1={run.teeth[index * 4]}
                  y1={run.teeth[index * 4 + 1]}
                  x2={run.teeth[index * 4]}
                  y2={run.teeth[index * 4 + 1]}
                />
              )}
            </For>
            <path data-slot="tips" ref={(element) => (run.tips = element)} />
          </g>
        )}
      </For>
    </g>
  )
}

// Growing: each tooth eases out over GROW ms, starting from the middle of each run and spreading to both ends over
// STAGGER ms.
// Retracting: every tooth eases in over RETRACT ms, together.
const GROW = 300
const STAGGER = 150
const RETRACT = 150

let frame = 0

/**
 * Moves each letter's combs towards out (`on(index)`) or in, from wherever they are, on one requestAnimationFrame
 * loop that writes the teeth and redraws the tip lines and fills each frame. With reduced motion they jump.
 */
function animate(letters: Letter[], on: (index: number) => boolean) {
  const now = performance.now()
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  letters.forEach((letter, index) => {
    const target = on(index) ? 1 : 0
    if (!letter || letter.target === target) return
    letter.from.set(letter.value)
    letter.target = target
    letter.start = now
    if (still) letter.value.fill(target)
  })
  if (still) return letters.forEach((letter) => letter && draw(letter))
  cancelAnimationFrame(frame)
  const tick = (time: number) => {
    const moving = letters.filter((letter) => letter && step(letter, time))
    if (moving.length) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}

/** One frame of one letter; false once it has arrived. */
export function step(letter: Letter, time: number) {
  const elapsed = time - letter.start
  const grow = letter.target === 1
  let offset = 0
  let moving = false
  for (const run of letter.runs) {
    const count = run.teeth.length / 4
    for (let index = 0; index < count; index++) {
      const fromMiddle = Math.abs(index / Math.max(1, count - 1) - 0.5) * 2
      const local = grow ? (elapsed - fromMiddle * STAGGER) / GROW : elapsed / RETRACT
      const t = Math.min(Math.max(local, 0), 1)
      const eased = grow ? 1 - (1 - t) ** 3 : t * t
      const from = letter.from[offset + index]!
      letter.value[offset + index] = from + (letter.target - from) * eased
      if (t < 1) moving = true
    }
    offset += count
  }
  draw(letter)
  return moving
}

/** Writes a letter's teeth at their grown share, and the spline through their tips. */
export function draw(letter: Letter) {
  let offset = 0
  for (const run of letter.runs) {
    const count = run.teeth.length / 4
    const bases: [number, number][] = []
    const tips: [number, number][] = []
    for (let index = 0; index < count; index++) {
      const [bx, by, tx, ty] = run.teeth.slice(index * 4, index * 4 + 4) as [number, number, number, number]
      const share = letter.value[offset + index]!
      const tip: [number, number] = [bx + (tx - bx) * share, by + (ty - by) * share]
      run.lines[index]?.setAttribute("x2", `${tip[0]}`)
      run.lines[index]?.setAttribute("y2", `${tip[1]}`)
      bases.push([bx, by])
      tips.push(tip)
    }
    const shown = tips.some((tip, index) => Math.abs(tip[0] - bases[index]![0]) + Math.abs(tip[1] - bases[index]![1]) > 0.5)
    const envelope = shown ? spline(tips, run.closed) : ""
    run.tips.setAttribute("d", envelope)
    run.fill.setAttribute(
      "d",
      !shown
        ? ""
        : run.closed
          ? `${envelope}${spline(bases, true)}`
          : `${envelope}L${spline([...bases].reverse(), false).slice(1)}Z`,
    )
    offset += count
  }
}

/** A Catmull-Rom spline through the points, as cubic Béziers. */
function spline(points: [number, number][], closed: boolean) {
  const at = (index: number) =>
    closed ? points[(index + points.length) % points.length]! : points[Math.min(Math.max(index, 0), points.length - 1)]!
  const round = (value: number) => Math.round(value * 10) / 10
  const segments = closed ? points.length : points.length - 1
  const parts = [`M${round(points[0]![0])} ${round(points[0]![1])}`]
  for (let index = 0; index < segments; index++) {
    const [p0, p1, p2, p3] = [at(index - 1), at(index), at(index + 1), at(index + 2)]
    parts.push(
      `C${round(p1[0] + (p2[0] - p0[0]) / 6)} ${round(p1[1] + (p2[1] - p0[1]) / 6)} ${round(p2[0] - (p3[0] - p1[0]) / 6)} ${round(p2[1] - (p3[1] - p1[1]) / 6)} ${round(p2[0])} ${round(p2[1])}`,
    )
  }
  return parts.join("") + (closed ? "Z" : "")
}
