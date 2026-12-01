import { createEffect, createSignal, onCleanup, onMount, Show } from "solid-js"
import { useI18n } from "~/components/i18n"
import { settingValue } from "~/design/state"
import { rows, type Screen } from "~/components/screens"
import { downloadUrl, fontName } from "~/lib/download"
import { inks, nerdShapes, shapes } from "~/components/motion-glyphs"

/**
 * "Motion": OpenCode's mark as a solid, drawn in OpenMono on the cell grid, that the visitor turns by dragging it or
 * with the arrow keys. Nothing moves without input: it rests, still, in a near-front three-quarter view; a drag turns
 * it and lets it coast to a stop where it is; a pinch on a trackpad makes it larger or smaller; R or a double-click
 * eases it back.
 *
 * The mark (services/site/src/asset/brand/opencode-logo-light.svg, 240 by 300) is five boxes: the frame's four bars,
 * 70 deep, and the lower inner square, a thinner slab set back from both faces. Each cell is sampled 2 by 3, each
 * sample a ray exact against the boxes. A face is lit flat, softly (the darkest is half the front's light), and filled
 * with a short run of the font's glyphs ordered by their measured ink; its edges, one cell thick, are drawn over the
 * fill in a lighter grey with ─ │ ╱ ╲ and box corners by their direction, so the edges define the form. The three
 * axes run through the middle in red, green and blue, hidden where the mark is in front of them. A cell is 0.6em by
 * 1.25em, so the samples are spaced to match; at rest the front bars are 7 cells wide each and their sides fall on
 * cell edges.
 *
 * Each colour is its own layer of row strings, so a frame writes one string per row and layer. The loop runs only
 * while something moves, and only while the pane is on screen.
 */
export function Motion(props: { screen: Screen; id: string; tab: string; ready?: (focus: () => void) => void }) {
  const { t } = useI18n()
  const width = props.screen.cols ?? 60
  // The drawing, then an empty row, then the footer, so the mark and its axes never touch the footer.
  const height = rows - 2
  const small = props.screen.small ?? width < 60
  const layers: Text[][] = []
  const state = {
    turn: [...rest],
    spin: [0, 0],
    from: [...rest],
    easing: -1,
    zoom: 1,
    zoomFrom: 1,
    axes: true,
    mode: 0,
    dragging: false,
    // A touch that has not yet shown which way it goes: sideways turns the mark, up or down scrolls the page.
    pending: false,
    x: 0,
    y: 0,
    time: 0,
  }
  let pane: HTMLDivElement | undefined
  let stage: HTMLDivElement | undefined
  let statusLine: HTMLSpanElement | undefined
  let status: Text | undefined
  let wake = () => {}
  // Enter: the footer answers with the download, in place of the angles.
  const [note, setNote] = createSignal("")

  props.ready?.(() => pane?.focus({ preventScroll: true }))

  // The styles this family can draw (braille only in Nerd), the M key cycling them, Design mode's "Motion style"
  // choosing one (production keeps the first).
  const nerd = props.screen.cells === "nerd"
  const styles = motionStyles.filter((style) => style !== "braille" || nerd)
  createEffect(() => {
    const index = styles.indexOf(settingValue("motion-style") as Mode)
    state.mode = Math.max(0, index)
    wake()
  })

  // The style on show, for its greys in app.css.
  const [style, setStyle] = createSignal<Mode>("shades")
  const draw = () => {
    setStyle(styles[state.mode] ?? "shades")
    const out = palette.map(() => Array.from({ length: height }, () => Array<string>(width).fill(" ")))
    render(width, height, matrix(state.turn), state.zoom, state.axes, styles[state.mode] ?? "shades", nerd, out)
    out.forEach((layer, index) =>
      layer.forEach((row, y) => {
        const text = layers[index]?.[y]
        const value = row.join("")
        if (text && text.data !== value) text.data = value
      }),
    )
    const angles = euler(matrix(state.turn))
    if (status)
      status.data = small
        ? `${degrees(angles.yaw)} · ${degrees(angles.pitch)}`
        : `yaw ${degrees(angles.yaw)}  pitch ${degrees(angles.pitch)}  ${styles[state.mode]}`
  }

  onMount(() => {
    if (!stage) return
    status = (statusLine?.firstChild as Text | null) ?? undefined
    palette.forEach((name) => {
      const layer = document.createElement("div")
      layer.className = `motion-layer motion-${name}`
      layers.push(
        Array.from({ length: height }, () => {
          const line = document.createElement("span")
          line.className = "line"
          const text = document.createTextNode("")
          line.append(text)
          layer.append(line)
          return text
        }),
      )
      stage?.append(layer)
    })

    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    let visible = false
    let frame = 0
    let last = 0
    const tick = (now: number) => {
      frame = 0
      const step = Math.min(0.05, (now - last) / 1000)
      last = now
      if (state.easing >= 0) {
        state.easing = Math.min(1, state.easing + step / 0.45)
        const k = 1 - (1 - state.easing) ** 3
        state.turn = slerp(state.from, rest, k)
        state.zoom = state.zoomFrom + (1 - state.zoomFrom) * k
        if (state.easing >= 1) state.easing = -1
      }
      if (state.easing < 0 && !state.dragging) {
        // Coasting: the spin a drag left dies away in about a second.
        const [sx = 0, sy = 0] = state.spin
        if (Math.abs(sx) + Math.abs(sy) > 0.01) {
          state.turn = turnBy(state.turn, sx * step, sy * step)
          const fade = Math.max(0, 1 - step * 3.2)
          state.spin = [sx * fade, sy * fade]
        }
        if (Math.abs(sx) + Math.abs(sy) <= 0.01) state.spin = [0, 0]
      }
      draw()
      const moving = state.dragging || state.easing >= 0 || (state.spin[0] ?? 0) !== 0 || (state.spin[1] ?? 0) !== 0
      if (moving && visible && !document.hidden) frame = requestAnimationFrame(tick)
    }
    wake = () => {
      if (frame || !visible) return draw()
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting)
      if (!visible && frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    })
    if (pane) observer.observe(pane)
    const motionless = () => reduced.matches
    state.time = 0
    reducedMotion = motionless
    draw()
    onCleanup(() => {
      if (frame) cancelAnimationFrame(frame)
      observer.disconnect()
    })
  })

  let reducedMotion = () => false

  const reset = () => {
    state.spin = [0, 0]
    if (reducedMotion()) {
      state.turn = [...rest]
      state.zoom = 1
      state.easing = -1
      return wake()
    }
    state.from = [...state.turn]
    state.zoomFrom = state.zoom
    state.easing = 0
    wake()
  }

  const down = (event: PointerEvent) => {
    if (event.button !== 0) return
    if (event.pointerType === "touch") {
      state.pending = true
      state.x = event.clientX
      state.y = event.clientY
      return
    }
    grab(event)
  }
  const grab = (event: PointerEvent) => {
    state.pending = false
    state.dragging = true
    state.easing = -1
    state.spin = [0, 0]
    state.x = event.clientX
    state.y = event.clientY
    state.time = event.timeStamp
    pane?.setPointerCapture(event.pointerId)
    pane?.toggleAttribute("data-dragging", true)
    wake()
  }
  const move = (event: PointerEvent) => {
    if (state.pending) {
      const dx = Math.abs(event.clientX - state.x)
      const dy = Math.abs(event.clientY - state.y)
      if (Math.max(dx, dy) < 8) return
      // Clearly sideways: the drag starts here. Otherwise the page scrolls (touch-action: pan-y, app.css).
      if (dx > dy * 1.5) return grab(event)
      state.pending = false
      return
    }
    if (!state.dragging || !stage) return
    // A drag across the pane turns the mark about one and a half times.
    const scale = 9.5 / stage.clientWidth
    const dx = (event.clientX - state.x) * scale
    const dy = (event.clientY - state.y) * scale
    const dt = Math.max(1, event.timeStamp - state.time) / 1000
    state.turn = turnBy(state.turn, dx, dy)
    state.spin = [(state.spin[0] ?? 0) * 0.4 + (dx / dt) * 0.6, (state.spin[1] ?? 0) * 0.4 + (dy / dt) * 0.6]
    state.x = event.clientX
    state.y = event.clientY
    state.time = event.timeStamp
  }
  const up = (event: PointerEvent) => {
    state.pending = false
    if (!state.dragging) return
    state.dragging = false
    // A drag that stopped before the release, or reduced motion, leaves no coasting.
    const still = event.timeStamp - state.time > 80 || reducedMotion()
    state.spin = still
      ? [0, 0]
      : [Math.max(-8, Math.min(8, state.spin[0] ?? 0)), Math.max(-8, Math.min(8, state.spin[1] ?? 0))]
    pane?.toggleAttribute("data-dragging", false)
    wake()
  }
  // A pinch on a trackpad: Chrome and Firefox send it as a wheel with the Control key set, Safari as its own gesture
  // events with the scale since the pinch began. Both are stopped here, or the browser would zoom the whole page.
  // A wheel without it scrolls the page, as before. The size is drawn once a frame.
  let pinch = 1
  let zooming = 0
  const zoomTo = (value: number) => {
    state.zoom = Math.max(0.4, Math.min(3, value))
    state.easing = -1
    if (zooming) return
    zooming = requestAnimationFrame(() => {
      zooming = 0
      wake()
    })
  }
  const wheel = (event: WheelEvent) => {
    if (!event.ctrlKey) return
    event.preventDefault()
    zoomTo(state.zoom * Math.exp(-event.deltaY * 0.01))
  }
  const gesture = (event: Event) => {
    event.preventDefault()
    if (event.type === "gesturestart") pinch = state.zoom
    if ("scale" in event && typeof event.scale === "number") zoomTo(pinch * event.scale)
  }
  onMount(() => {
    pane?.addEventListener("gesturestart", gesture)
    pane?.addEventListener("gesturechange", gesture)
    onCleanup(() => cancelAnimationFrame(zooming))
  })

  const key = (event: KeyboardEvent) => {
    event.stopPropagation()
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const turns: Record<string, [number, number]> = {
      ArrowLeft: [-0.17, 0],
      ArrowRight: [0.17, 0],
      ArrowUp: [0, -0.17],
      ArrowDown: [0, 0.17],
    }
    const turn = turns[event.key]
    const press = turn ? () => (state.turn = turnBy(state.turn, turn[0], turn[1])) : actions[event.key.toLowerCase()]
    if (!press) return
    event.preventDefault()
    state.easing = -1
    press()
    wake()
  }
  const actions: Record<string, () => void> = {
    enter: () => setNote(fontName()),
    r: () => reset(),
    a: () => (state.axes = !state.axes),
    m: () => (state.mode = (state.mode + 1) % styles.length),
  }

  return (
    <div
      ref={pane}
      id={props.id}
      class="screen motion"
      role="tabpanel"
      tabindex="0"
      aria-labelledby={props.tab}
      aria-roledescription={t("screen.motion.view")}
      data-scheme={props.screen.scheme}
      data-style={style()}
      style={{ "--cols": width, "--rows": rows }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDblClick={reset}
      on:wheel={wheel}
      on:keydown={key}
    >
      <span class="visually-hidden">
        {props.screen.label}. {t("screen.motion.how")}
      </span>
      {/* The drawing and the footer's angles and keys are for the eye; the download in the footer is a real link. */}
      <div class="motion-grid">
        <div ref={stage} class="motion-stage" aria-hidden="true" />
        <span class="line" aria-hidden="true" />
        <span class="line motion-status">
          <span class="t-d" ref={statusLine} hidden={Boolean(note())} aria-hidden="true">
            {small ? "020° · 012°" : "yaw 020°  pitch 012°  shades"}
          </span>
          <span hidden={!note()}>
            <span class="t-d">{t("screen.motion.free")} </span>
            <span class="t-d" aria-hidden="true">
              ·{" "}
            </span>
            <a class="t-link" href={downloadUrl()} onPointerDown={(event) => event.stopPropagation()}>
              {t("screen.motion.download", { font: note() })}
            </a>
          </span>
          <Show
            when={small}
            fallback={
              <span aria-hidden="true">
                <span class="t-key">{t("screen.motion.drag")}</span> {t("screen.motion.spin")}
                {/* The keys' hints: not on a touch screen, which has no keys (app.css). */}
                <span data-hint="key">
                  {" "}
                  <span class="t-key">←↑→↓</span> {t("screen.motion.turn")}{" "}
                  <span class="t-key">a</span> {t("screen.motion.axes")}{" "}
                  <span class="t-key">m</span> {t("screen.motion.mode")}{" "}
                  <span class="t-key">r</span> {t("screen.motion.reset")}
                </span>
              </span>
            }
          >
            {/* On a phone the note takes the whole footer. */}
            <span hidden={Boolean(note())} aria-hidden="true">
              <span class="t-key">{t("screen.motion.dragShort")}</span> {t("screen.motion.spinShort")}
              <span data-hint="key">
                {" "}
                <span class="t-key">a</span> {t("screen.motion.axesShort")}{" "}
                <span class="t-key">r</span> {t("screen.motion.resetShort")}
              </span>
            </span>
          </Show>
        </span>
      </div>
    </div>
  )
}

// The styles, the default first; braille only where the font has it (Nerd).
export const motionStyles = ["shades", "shape", "blocks", "lines", "ascii", "braille"] as const
type Mode = (typeof motionStyles)[number]

// The layers, back to front: the faces in shade, half light and light, the edges, then the axes.
const palette = ["shade", "half", "light", "rim", "x", "y", "z"] as const

// The fill, a short run of the font's glyphs ordered by their measured ink (: at 0.047 of the cell to % at 0.226),
// none of the heaviest: the faces stay soft and the edges draw the form.
const ramp = [":", ";", "=", "+", "*", "%"]

// The pose it rests in: turned 20° and tipped 12° (a quaternion: w, x, y, z), pitch applied first so the front's top
// and bottom stay level.
const rest = multiply(axisAngle([0, 1, 0], (20 * Math.PI) / 180), axisAngle([1, 0, 0], (12 * Math.PI) / 180))

// The mark in its own units, y up, the front toward the viewer at rest: [min x, min y, min z, max x, max y, max z].
const boxes = [
  [-120, -150, -35, -60, 150, 35],
  [60, -150, -35, 120, 150, 35],
  [-60, 90, -35, 60, 150, 35],
  [-60, -150, -35, 60, -90, 35],
  // The lower inner square: set back from the front by half the depth and from the back by 15.
  [-60, -90, -20, 60, 30, 0],
]

const eye = 2600
// The light, from in front, a little up and to the right: each face is lit flat, and at rest the front is the
// brightest, the top half lit, the left side, turned toward the viewer, in shade, two or three steps apart.
const light = normalize([0.25, 0.25, 0.93])

// The axes: [direction, length either side, label].
const axes = [
  [[1, 0, 0], 168, "x"],
  [[0, 1, 0], 184, "y"],
  [[0, 0, 1], 118, "z"],
] as const

/**
 * At rest the front bars come out 7 cells wide, with their sides on cell edges: the scale and the sideways offset
 * that make it so, from where the rest pose puts the front's outer and inner edges.
 */
const fit = (() => {
  const m = matrix(rest)
  const project = (p: number[]) => {
    const w = apply(m, p)
    return ((w[0] ?? 0) * eye) / (eye - (w[2] ?? 0))
  }
  const outer = project([-120, 0, 35])
  const inner = project([-60, 0, 35])
  const unit = (inner - outer) / (7 * 0.6)
  return { unit, outer }
})()

// The samples in a cell: 3 across, 4 down, as the glyph table is measured.
const across = 3
const down = 4
const per = across * down

/**
 * Casts the rays (3 by 4 per cell) and draws the mark in the chosen style, then the axes over it.
 *
 * - shape: each face filled with the ramp by its light; at the silhouette and where faces meet, the glyph whose
 *   measured ink best matches where the surface falls in the cell (▟ ▄ ╱ _ and the like).
 * - blocks: quadrant blocks, 2 by 2 per cell, one grey per cell by its light.
 * - shades: ░ ▒ ▓ by the light, quadrant blocks along the edges.
 * - lines: the edges alone, over a faint dot on the lit faces.
 * - ascii: the ramp, edges in ─ │ ╱ ╲ and box corners.
 * - braille (Nerd): 2 by 4 dots per cell, as many lit as the face's light.
 */
function render(
  width: number,
  height: number,
  m: number[],
  zoom: number,
  showAxes: boolean,
  mode: Mode,
  nerd: boolean,
  out: string[][][],
) {
  // The mark's units to an em: fewer when it is drawn larger.
  const unit = fit.unit / zoom
  // The sideways offset that puts the front's outer edge on a cell edge at rest.
  const column = fit.outer / (0.6 * unit) + width / 2
  const nudge = (Math.round(column) - column) * 0.6 * unit
  const inverse = transpose(m)
  const start = apply(inverse, [0, 0, eye])
  const cells = width * height
  const keys = new Int32Array(cells)
  const tones = new Float32Array(cells)
  const depths = new Float32Array(cells).fill(Infinity)
  const coverage = new Uint8Array(cells)
  const sampleKeys = new Int32Array(cells * per)
  const sampleTones = new Float32Array(cells * per)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x
      const faces = new Map<number, { count: number; tone: number }>()
      let hits = 0
      for (let sy = 0; sy < down; sy++) {
        for (let sx = 0; sx < across; sx++) {
          const screenX = (x + (sx + 0.5) / across - width / 2) * 0.6 * unit - nudge
          const screenY = (height / 2 - y - (sy + 0.5) / down) * 1.25 * unit
          const hit = cast(start, apply(inverse, [screenX, screenY, -eye]))
          if (!hit) continue
          hits++
          const normal = apply(m, hit.normal)
          const facing = Math.max(0, dot(normal, light))
          // A high ambient keeps the range soft: the darkest face is half the front's light. The hole's walls and
          // the inner square get a little less.
          const inside = Math.abs(hit.point[0] ?? 0) < 60.5 && Math.abs(hit.point[1] ?? 0) < 90.5 && hit.box < 4 ? 0.86 : 1
          const tone = Math.min(1, (0.5 + 0.5 * facing) * inside * (hit.box === 4 ? 0.82 : 1))
          sampleKeys[index * per + sy * across + sx] = hit.key
          sampleTones[index * per + sy * across + sx] = tone
          const face = faces.get(hit.key) ?? { count: 0, tone: 0 }
          face.count++
          face.tone = tone
          faces.set(hit.key, face)
          depths[index] = Math.min(depths[index] ?? Infinity, hit.t)
        }
      }
      coverage[index] = hits
      if (!hits) continue
      const main = [...faces.entries()].sort((a, b) => b[1].count - a[1].count)[0]
      keys[index] = main?.[0] ?? 0
      tones[index] = main?.[1].tone ?? 0
    }
  }

  const candidates = nerd ? shapes + nerdShapes : shapes
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x
      const hits = coverage[index] ?? 0
      if (!hits) continue
      const tone = tones[index] ?? 0
      const layer = tone < 0.62 ? 0 : tone < 0.8 ? 1 : 2
      const samples = Array.from({ length: per }, (_, i) => ({
        key: sampleKeys[index * per + i] ?? 0,
        tone: sampleTones[index * per + i] ?? 0,
      }))
      const mixed = hits < per || samples.some((sample) => sample.key !== keys[index])
      const edge = hits === per && onEdge(keys, depths, coverage, width, height, x, y)
      const fill = () => ramp[step(tone)] ?? "+"
      if (mode === "blocks" || mode === "shades") {
        const mask = quadrants(samples)
        if (mode === "shades" && hits === per && !mixed && !edge) {
          set(out, layer, x, y, tone < 0.62 ? "░" : tone < 0.8 ? "▒" : "▓")
          continue
        }
        set(out, layer, x, y, blockOf[mask] ?? " ")
        continue
      }
      if (mode === "braille") {
        set(out, layer, x, y, braille(samples, x, y))
        continue
      }
      if (mode === "shape") {
        if (!mixed && !edge) {
          set(out, layer, x, y, fill())
          continue
        }
        // The glyph whose ink best matches where the surface is in the cell, at the fill's own density, so an edge
        // is as light as the face it bounds.
        const target = samples.map((sample) => (sample.key ? density(sample.tone) : 0))
        set(out, layer, x, y, closest(target, candidates))
        continue
      }
      // ascii and lines: the edges in line glyphs, the faces in the ramp or a faint dot.
      if (hits < per) {
        set(out, 3, x, y, line(samples))
        continue
      }
      if (edge) {
        set(out, 3, x, y, edgeGlyph(keys, width, height, x, y))
        continue
      }
      if (mode === "lines") {
        if (tone >= 0.8) set(out, 0, x, y, "·")
        continue
      }
      set(out, layer, x, y, fill())
    }
  }

  if (!showAxes) return
  const solid = mode === "blocks" || mode === "shades"
  axes.forEach(([direction, length, label], index) => {
    const reach = apply(m, [...direction].map((value) => value * length))
    const steps = 260
    let previous: number[] | undefined
    for (let i = 0; i <= steps; i++) {
      const k = -1 + (2 * i) / steps
      const p = [(reach[0] ?? 0) * k, (reach[1] ?? 0) * k, (reach[2] ?? 0) * k]
      const s = eye / (eye - (p[2] ?? 0))
      const cx = Math.floor(((p[0] ?? 0) * s + nudge) / (0.6 * unit) + width / 2)
      const cy = Math.floor(height / 2 - ((p[1] ?? 0) * s) / (1.25 * unit))
      if (cx < 0 || cy < 0 || cx >= width || cy >= height) continue
      const at = cy * width + cx
      // Shown only in front of the mark: hidden behind it and where it lies in a face.
      const distance = eye - (p[2] ?? 0)
      if ((depths[at] ?? Infinity) < distance + 2) continue
      if (previous && previous[0] === cx && previous[1] === cy) continue
      previous = [cx, cy]
      const dx = (reach[0] ?? 0) / 0.6
      const dy = (reach[1] ?? 0) / 1.25
      const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 180) % 180
      const glyph = angle < 22.5 || angle >= 157.5 ? "─" : angle < 67.5 ? "╱" : angle < 112.5 ? "│" : "╲"
      // Over a block or a shade the axis draws on top of it (its own layer), so the face stays whole; over a glyph it
      // takes the cell, or the two would tangle.
      if (!solid || !coverage[at])
        out.forEach((layer) => {
          const row = layer[cy]
          if (row) row[cx] = " "
        })
      set(out, 4 + index, cx, cy, glyph)
    }
    // The label, in the cell just past the positive end, along the axis's direction on screen.
    const s = eye / (eye - (reach[2] ?? 0))
    const ex = ((reach[0] ?? 0) * s + nudge) / (0.6 * unit) + width / 2
    const ey = height / 2 - ((reach[1] ?? 0) * s) / (1.25 * unit)
    const sideways = Math.abs((reach[0] ?? 0) / 0.6) >= Math.abs((reach[1] ?? 0) / 1.25)
    const lx = Math.floor(ex) + (sideways ? Math.sign(reach[0] ?? 0) : 0)
    const ly = Math.floor(ey) - (sideways ? 0 : Math.sign(reach[1] ?? 0))
    if (lx < 0 || ly < 0 || lx >= width || ly >= height) return
    if ((depths[ly * width + lx] ?? Infinity) < eye - (reach[2] ?? 0)) return
    if (!solid || !coverage[ly * width + lx])
      out.forEach((layer) => {
        const row = layer[ly]
        if (row) row[lx] = " "
      })
    set(out, 4 + index, lx, ly, label)
  })
}

function set(out: string[][][], layer: number, x: number, y: number, glyph: string) {
  const row = out[layer]?.[y]
  if (row) row[x] = glyph
}

/**
 * Whether a full cell is on an edge: a neighbour is empty, further away, or another face of the same corner (the
 * lower key draws it, so each edge is one cell thick). A partly covered neighbour draws the line itself.
 */
function onEdge(keys: Int32Array, depths: Float32Array, coverage: Uint8Array, width: number, height: number, x: number, y: number) {
  const index = y * width + x
  const key = keys[index] ?? 0
  const mine = depths[index] ?? 0
  return [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ].some(([nx = 0, ny = 0]) => {
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) return true
    const other = keys[ny * width + nx] ?? 0
    if (other === key) return false
    if (!other) return true
    if ((coverage[ny * width + nx] ?? 0) < per) return false
    const theirs = depths[ny * width + nx] ?? 0
    return theirs > mine + 12 || (Math.abs(theirs - mine) <= 12 && other > key)
  })
}

/** The ramp's step for a face's light. */
function step(tone: number) {
  return Math.max(0, Math.min(ramp.length - 1, Math.round(((tone - 0.45) / 0.55) * (ramp.length - 1))))
}

/** The measured ink of the ramp's glyph for a face's light, so a matched edge is as dense as the fill. */
function density(tone: number) {
  const ink = inks[ramp[step(tone)] ?? "+"]
  return ink ? ink.reduce((sum, value) => sum + value, 0) / ink.length : 0.15
}

/** The glyph whose measured ink (motion-glyphs.ts) is nearest the cell's samples. */
function closest(target: number[], candidates: string) {
  let best = " "
  let error = target.reduce((sum, value) => sum + value * value, 0)
  for (const glyph of candidates) {
    const ink = inks[glyph]
    if (!ink) continue
    let sum = 0
    for (let i = 0; i < per; i++) {
      const d = (target[i] ?? 0) - (ink[i] ?? 0)
      sum += d * d
    }
    if (sum < error) {
      error = sum
      best = glyph
    }
  }
  return best
}

/** The quadrants a cell's samples cover (top left, top right, bottom left, bottom right as bits 1, 2, 4, 8). */
function quadrants(samples: { key: number }[]) {
  const quarter = (columns: number[], rows: number[]) => {
    const total = rows.reduce((sum, row) => sum + columns.reduce((inner, col) => inner + (samples[row * across + col]?.key ? (col === 1 ? 0.5 : 1) : 0), 0), 0)
    return total >= rows.length * 0.75
  }
  return (
    (quarter([0, 1], [0, 1]) ? 1 : 0) |
    (quarter([1, 2], [0, 1]) ? 2 : 0) |
    (quarter([0, 1], [2, 3]) ? 4 : 0) |
    (quarter([1, 2], [2, 3]) ? 8 : 0)
  )
}

// The block for each quadrant mask.
const blockOf = [" ", "▘", "▝", "▀", "▖", "▌", "▞", "▛", "▗", "▚", "▐", "▜", "▄", "▙", "▟", "█"]

// An ordered dither for the braille dots, 2 across and 4 down.
const dither = [0.06, 0.56, 0.81, 0.31, 0.19, 0.69, 0.94, 0.44]

/** A braille cell: a dot where the surface is, lit when the face's light beats the dither at that dot. */
function braille(samples: { key: number; tone: number }[], x: number, y: number) {
  // Dots 1–8: left column top to bottom (1, 2, 3, 7), right column (4, 5, 6, 8).
  const bits = [
    [0, 0, 0x01],
    [0, 1, 0x02],
    [0, 2, 0x04],
    [0, 3, 0x40],
    [1, 0, 0x08],
    [1, 1, 0x10],
    [1, 2, 0x20],
    [1, 3, 0x80],
  ]
  let code = 0
  for (const [col = 0, row = 0, bit = 0] of bits) {
    const sample = samples[row * across + (col ? 2 : 0)]
    if (!sample?.key) continue
    const threshold = dither[(row * 2 + col + (x % 2) * 3 + (y % 2) * 5) % 8] ?? 0.5
    if ((sample.tone - 0.4) / 0.6 >= threshold * 0.85) code |= bit
  }
  return String.fromCodePoint(0x2800 + code)
}

/**
 * An edge's glyph from the cells around it on its face: a face's corner leaves four of the nine on the face (a box
 * corner), a straight or slanting edge more (a line across the gradient; angles on screen, y up, in em, 0–180°).
 */
function edgeGlyph(keys: Int32Array, width: number, height: number, x: number, y: number) {
  const key = keys[y * width + x] ?? 0
  const same = (nx: number, ny: number) =>
    nx >= 0 && ny >= 0 && nx < width && ny < height && keys[ny * width + nx] === key ? 1 : 0
  let count = 0
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) count += same(x + dx, y + dy)
  const gx =
    same(x + 1, y - 1) + 2 * same(x + 1, y) + same(x + 1, y + 1) - (same(x - 1, y - 1) + 2 * same(x - 1, y) + same(x - 1, y + 1))
  const gy =
    same(x - 1, y + 1) + 2 * same(x, y + 1) + same(x + 1, y + 1) - (same(x - 1, y - 1) + 2 * same(x, y - 1) + same(x + 1, y - 1))
  if (count <= 4 && Math.abs(gx) >= 2 && Math.abs(gy) >= 2) return gy > 0 ? (gx > 0 ? "┌" : "┐") : gx > 0 ? "└" : "┘"
  const angle = ((Math.atan2(gx / 0.6, gy / 1.25) * 180) / Math.PI + 360) % 180
  return angle < 22.5 || angle >= 157.5 ? "─" : angle < 67.5 ? "╲" : angle < 112.5 ? "│" : "╱"
}

/** A line for a cell a face partly covers: the edge's direction from where its samples meet the face. */
function line(samples: { key: number }[]) {
  const on = (col: number, row: number) => (samples[row * across + col]?.key ? 1 : 0)
  const left = [0, 1, 2, 3].reduce((sum, row) => sum + on(0, row), 0)
  const right = [0, 1, 2, 3].reduce((sum, row) => sum + on(2, row), 0)
  const top = [0, 1, 2].reduce((sum, col) => sum + on(col, 0) + on(col, 1), 0)
  const bottom = [0, 1, 2].reduce((sum, col) => sum + on(col, 2) + on(col, 3), 0)
  const gx = right - left
  const gy = bottom - top
  if (Math.abs(gx) >= 2 && Math.abs(gy) <= 2) return "│"
  if (Math.abs(gy) >= 2 && Math.abs(gx) <= 1) return gy > 0 ? "_" : "¯"
  if (gx === 0 && gy === 0) return "─"
  return gx * gy > 0 ? "╲" : "╱"
}

/** The nearest box a ray meets: where (in the mark's units), which face (its plane, as a key) and its normal. */
function cast(origin: number[], direction: number[]) {
  let best: { near: number; t: number; key: number; normal: number[]; box: number; point: number[] } | undefined
  boxes.forEach((box, index) => {
    let near = -Infinity
    let far = Infinity
    let axis = 0
    let sign = 0
    for (let a = 0; a < 3; a++) {
      const o = origin[a] ?? 0
      const d = direction[a] ?? 0
      const low = box[a] ?? 0
      const high = box[a + 3] ?? 0
      if (Math.abs(d) < 1e-9) {
        if (o < low || o > high) return
        continue
      }
      const t1 = (low - o) / d
      const t2 = (high - o) / d
      const enter = Math.min(t1, t2)
      if (enter > near) {
        near = enter
        axis = a
        sign = t1 < t2 ? -1 : 1
      }
      far = Math.min(far, Math.max(t1, t2))
    }
    if (near > far || near <= 0) return
    if (best && near >= best.near) return
    const normal = [0, 0, 0]
    normal[axis] = sign
    const plane = Math.round(sign < 0 ? (box[axis] ?? 0) : (box[axis + 3] ?? 0))
    const point = origin.map((value, a) => value + (direction[a] ?? 0) * near)
    // The ray's direction is eye-to-screen, so t times its length is the distance from the eye.
    const t = near * Math.hypot(direction[0] ?? 0, direction[1] ?? 0, direction[2] ?? 0)
    best = { near, t, key: (axis * 2 + (sign > 0 ? 1 : 0) + 1) * 1000 + plane + 500, normal, box: index, point }
  })
  return best
}

// Quaternions (w, x, y, z) for the turn, and 3×3 matrices (row by row) to apply it.

function axisAngle(axis: number[], angle: number) {
  const s = Math.sin(angle / 2)
  return [Math.cos(angle / 2), (axis[0] ?? 0) * s, (axis[1] ?? 0) * s, (axis[2] ?? 0) * s]
}

function multiply(a: number[], b: number[]) {
  const [aw = 0, ax = 0, ay = 0, az = 0] = a
  const [bw = 0, bx = 0, by = 0, bz = 0] = b
  return [
    aw * bw - ax * bx - ay * by - az * bz,
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
  ]
}

/** A turn by a drag: about the screen's vertical for a sideways drag, its horizontal for an upward one. */
function turnBy(q: number[], yaw: number, pitch: number) {
  const next = multiply(multiply(axisAngle([0, 1, 0], yaw), axisAngle([1, 0, 0], pitch)), q)
  const length = Math.hypot(...next)
  return next.map((value) => value / length)
}

function slerp(a: number[], b: number[], k: number) {
  const cos = a.reduce((sum, value, i) => sum + value * (b[i] ?? 0), 0)
  const target = cos < 0 ? b.map((value) => -value) : b
  const c = Math.abs(cos)
  if (c > 0.9995) return normalize(a.map((value, i) => value + ((target[i] ?? 0) - value) * k))
  const angle = Math.acos(c)
  const sa = Math.sin((1 - k) * angle) / Math.sin(angle)
  const sb = Math.sin(k * angle) / Math.sin(angle)
  return a.map((value, i) => value * sa + (target[i] ?? 0) * sb)
}

function matrix(q: number[]) {
  const [w = 1, x = 0, y = 0, z = 0] = q
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
    2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
    2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y),
  ]
}

function transpose(m: number[]) {
  return [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i] ?? 0)
}

function apply(m: number[], v: number[]) {
  const [x = 0, y = 0, z = 0] = v
  return [0, 3, 6].map((row) => (m[row] ?? 0) * x + (m[row + 1] ?? 0) * y + (m[row + 2] ?? 0) * z)
}

/** The turn as yaw (about y) and pitch (about x, applied first), for the status line. */
function euler(m: number[]) {
  return { yaw: Math.atan2(m[2] ?? 0, m[8] ?? 1), pitch: Math.asin(Math.max(-1, Math.min(1, -(m[5] ?? 0)))) }
}

function degrees(radians: number) {
  return `${String(Math.round((((radians * 180) / Math.PI) % 360) + 360) % 360).padStart(3, "0")}°`
}

function dot(a: number[], b: number[]) {
  return (a[0] ?? 0) * (b[0] ?? 0) + (a[1] ?? 0) * (b[1] ?? 0) + (a[2] ?? 0) * (b[2] ?? 0)
}

function normalize(v: number[]) {
  const length = Math.hypot(...v)
  return v.map((value) => value / length)
}
