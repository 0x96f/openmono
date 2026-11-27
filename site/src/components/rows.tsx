import { For, type JSX } from "solid-js"
import { weights, widths } from "~/content/facts"

// `short` is the line a phone shows, so the row stays on one line at the same size.
export type Row = { label: string; text: string; short?: string; style?: JSX.CSSProperties }

/**
 * Rows of samples (weights, widths, styles) on a dark, high-contrast panel: each name on its own line, then its
 * sample, as large as the panel allows (app.css). `--chars` is the longest sample's length, so it still fits on one
 * line; `--short-chars` is the same for the lines a phone shows.
 */
export function Rows(props: { rows: Row[] }) {
  return (
    <div class="panel sample-rows">
      <div
        class="rows"
        style={{
          "--chars": Math.max(...props.rows.map((row) => row.text.length)),
          "--short-chars": Math.max(...props.rows.map((row) => (row.short ?? row.text).length)),
        }}
      >
        <For each={props.rows}>
          {(row) => (
            <div class="row">
              <span>{row.label}</span>
              <p style={row.style}>
                <span data-slot="long">{row.text}</span>
                {row.short && <span data-slot="short">{row.short}</span>}
              </p>
            </div>
          )}
        </For>
      </div>
    </div>
  )
}

/** The nine weights. */
export function WeightRows(props: { texts: string[]; short?: string[] }) {
  return (
    <Rows
      rows={weights.map(([name, weight], index) => ({
        label: `${name} ${weight}`,
        text: props.texts[index] ?? "",
        short: props.short?.[index],
        style: { "font-weight": weight },
      }))}
    />
  )
}

/** The five widths, each the same line. */
export function WidthRows(props: { text: string; short?: string }) {
  return (
    <Rows
      rows={widths.map(([name, stretch]) => ({
        label: name,
        text: props.text,
        short: props.short,
        style: { "font-stretch": stretch },
      }))}
    />
  )
}
