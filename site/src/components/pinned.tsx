import { createEffect, createSignal, For, onCleanup, Show } from "solid-js"
import { brackets, type Comb, crosshairs, draw, type Letter, LetterCombs, lines, step } from "./glyphs"

type Drawn = { contours: string[]; on: number[]; off: number[]; combs: { closed: boolean; outer: boolean; teeth: number[] }[] }

// From script/outlines.py: the Letters grid's glyphs in OpenMono Regular, one cell each from x = 0. Loaded on the
// first pin, as its own chunk.
const load = () => import("~/lib/outlines/letters.json").then((module) => module.default as Record<string, Drawn>)

// The sequence, in ms from the pin: the outline draws itself, the points and handles pop in one after another
// along the contour, then the combs grow from the middle of each curve (glyphs.tsx).
const OUTLINE = 420
const POINTS_AT = 300
const POINTS_STAGGER = 160
const POINT = 160
const COMBS_AT = 520
const POINT_SIZE = { on: 6, off: 7, hole: 4 }

/**
 * The pinned letter in the Letters preview, drawn as the hero draws the name on hover (glyphs.tsx): its cell
 * between crosshairs on the cap line and the descender, its outline, its points and handles, and its combs on the
 * outer curves, in the same classes, so Design mode's hero settings apply. Pinning plays the sequence above on one
 * requestAnimationFrame loop, from the start each time; unpinning fades it out (app.css). With reduced motion it
 * shows at once. The viewBox is the preview's, so it sits on the plain glyph.
 */
export function Pinned(props: { glyph?: string; viewBox: string }) {
  // Loaded on the first pin into a plain signal: a resource would suspend the page's root boundary while it loads,
  // blanking the page for a moment and jumping it to the top.
  const [data, setData] = createSignal<Record<string, Drawn>>()
  createEffect(() => props.glyph && !data() && load().then(setData))
  // The last pinned glyph stays drawn while the drawing fades out.
  const [shown, setShown] = createSignal<string>()
  createEffect(() => props.glyph && setShown(props.glyph))
  return (
    <Show when={data()?.[shown() ?? ""]} keyed>
      {(drawn) => <Drawing drawn={drawn} on={!!props.glyph} viewBox={props.viewBox} />}
    </Show>
  )
}

function Drawing(props: { drawn: Drawn; on: boolean; viewBox: string }) {
  let svg!: SVGSVGElement
  const contours: SVGPathElement[] = []
  const points: { element: SVGPathElement; size: number; order: number }[] = []
  const handles: { element: SVGLineElement; from: [number, number]; to: [number, number]; order: number }[] = []
  let letter: Letter | undefined
  let frame = 0

  // Plays from the start when drawn (each glyph gets its own drawing), and when the same glyph is pinned again.
  createEffect(() => {
    if (props.on) queueMicrotask(play)
  })
  onCleanup(() => cancelAnimationFrame(frame))

  const play = () => {
    cancelAnimationFrame(frame)
    const box = svg.getBoundingClientRect()
    const [, , width, height] = props.viewBox.split(" ").map(Number) as [number, number, number, number]
    const scale = Math.min(box.width / width, box.height / height) || 1
    // The points keep their size on screen, but shrink a little when the letter is drawn small (a phone).
    const pointScale = Math.min(1, Math.max(0.5, scale / 0.35))
    const lengths = contours.map((path) => path.getTotalLength())
    contours.forEach((path, index) => {
      path.style.strokeWidth = `${1.25 / scale}`
      path.style.strokeDasharray = `${lengths[index]}`
    })
    if (letter) {
      letter.from.fill(0)
      letter.value.fill(0)
      letter.target = 1
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const start = performance.now()
    // From wherever the plain glyph already is: switching from one pinned letter to another keeps it faded, so the
    // new letter doesn't flash in full before its outline draws.
    const stage = svg.parentElement
    const plainFrom = Number.parseFloat(stage?.style.getPropertyValue("--plain") || "1")
    if (letter) letter.start = start + (still ? -10000 : COMBS_AT)
    const tick = (time: number) => {
      const elapsed = still ? 10000 : time - start
      const outline = ease(elapsed / OUTLINE)
      contours.forEach((path, index) => (path.style.strokeDashoffset = `${lengths[index]! * (1 - outline)}`))
      stage?.style.setProperty("--plain", `${plainFrom + (0.1 - plainFrom) * outline}`)
      const count = Math.max(1, points.length - 1)
      for (const item of points) {
        const share = ease((elapsed - POINTS_AT - (item.order / count) * POINTS_STAGGER) / POINT)
        item.element.style.strokeWidth = `${item.size * pointScale * share}`
      }
      const lineCount = Math.max(1, handles.length - 1)
      for (const item of handles) {
        const share = ease((elapsed - POINTS_AT - (item.order / lineCount) * POINTS_STAGGER) / POINT)
        item.element.setAttribute("x2", `${item.from[0] + (item.to[0] - item.from[0]) * share}`)
        item.element.setAttribute("y2", `${item.from[1] + (item.to[1] - item.from[1]) * share}`)
      }
      const combs = letter ? step(letter, still ? letter.start + 10000 : time) : false
      if (still) return letter && draw(letter)
      if (elapsed < COMBS_AT || combs) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }

  const runs = (): Comb[] => props.drawn.combs.map((run) => ({ ...run, teeth: teeth(run.teeth, run.closed) }))
  const on = () => pairs(props.drawn.on)
  const off = () => pairs(props.drawn.off)
  return (
    <svg
      ref={svg}
      class="glyph-view pinned-view"
      viewBox={props.viewBox}
      data-state={props.on ? "in" : "out"}
      aria-hidden="true"
    >
      <g data-layer="cells">
        <rect x="0" y={lines[0]} width="600" height={lines[1]! - lines[0]!} data-active="" />
        <path data-slot="crosshairs" d={crosshairs([0, 600])} />
        <path data-slot="brackets" d={brackets([0, 600])} />
      </g>
      <g data-layer="outline">
        <For each={props.drawn.contours}>{(d, index) => <path d={d} ref={(element) => (contours[index()] = element)} />}</For>
      </g>
      <g data-layer="combs">
        <LetterCombs runs={runs()} ref={(made) => (letter = made)} />
      </g>
      <g data-layer="points">
        <For each={handleLines(props.drawn.contours)}>
          {(line, index) => (
            <line
              data-slot="handle"
              x1={line[0][0]}
              y1={line[0][1]}
              x2={line[0][0]}
              y2={line[0][1]}
              ref={(element) => (handles[index()] = { element, from: line[0], to: line[1], order: index() })}
            />
          )}
        </For>
        <For each={off()}>
          {(at, index) => (
            <>
              <path
                data-slot="off"
                d={`M${at[0]} ${at[1]}h0`}
                ref={(element) => (points[on().length + index() * 2] = { element, size: POINT_SIZE.off, order: index() })}
              />
              <path
                data-slot="off-hole"
                d={`M${at[0]} ${at[1]}h0`}
                ref={(element) => (points[on().length + index() * 2 + 1] = { element, size: POINT_SIZE.hole, order: index() })}
              />
            </>
          )}
        </For>
        <For each={on()}>
          {(at, index) => (
            <path
              data-slot="on"
              d={`M${at[0]} ${at[1]}h0`}
              ref={(element) => (points[index()] = { element, size: POINT_SIZE.on, order: index() })}
            />
          )}
        </For>
      </g>
    </svg>
  )
}

const ease = (t: number) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3

const pairs = (flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2]!, flat[i * 2 + 1]!] as [number, number])

/**
 * The comb's teeth, [bx, by, tx, ty, ...], from the file's [bx, by, length, dx, dy, length, ...]: the bases from
 * their steps, each tooth along the curve's normal there (from the bases either side), its length signed to a side.
 */
function teeth(packed: number[], closed: boolean) {
  const bases: [number, number][] = []
  const lengths: number[] = []
  for (let i = 0; i < packed.length; i += 3) {
    const last = bases[bases.length - 1]
    bases.push(last ? [last[0] + packed[i]!, last[1] + packed[i + 1]!] : [packed[i]!, packed[i + 1]!])
    lengths.push(packed[i + 2]!)
  }
  return bases.flatMap((base, i) => {
    const at = (j: number) => (closed ? bases[(j + bases.length) % bases.length]! : bases[Math.min(Math.max(j, 0), bases.length - 1)]!)
    const [prev, next] = [at(i - 1), at(i + 1)]
    const normal = [next[1] - prev[1], -(next[0] - prev[0])]
    const size = Math.hypot(normal[0]!, normal[1]!) || 1
    return [base[0], base[1], base[0] + (normal[0]! / size) * lengths[i]!, base[1] + (normal[1]! / size) * lengths[i]!]
  })
}

/** The handle lines of each curve in the contours' paths: from the curve's start to its control, and from its end. */
function handleLines(contours: string[]) {
  const out: [[number, number], [number, number]][] = []
  for (const d of contours) {
    let current: [number, number] = [0, 0]
    for (const [, command, args] of d.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
      const values = args!.trim().split(/\s+/).filter(Boolean).map(Number)
      if (command === "Q") {
        const control: [number, number] = [values[0]!, values[1]!]
        const end: [number, number] = [values[2]!, values[3]!]
        out.push([current, control], [end, control])
        current = end
      } else if (command !== "Z") current = [values[0]!, values[1]!]
    }
  }
  return out
}
