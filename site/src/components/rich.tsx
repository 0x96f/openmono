import { For } from "solid-js"
import { parse, type Inline } from "~/content/rich"

/**
 * Copy from src/content as elements: links, code and bold in a line; paragraphs and lists when there is more than one
 * block. One paragraph is drawn bare, for the caller's own element.
 */
export function Rich(props: { text: string }) {
  const blocks = parse(props.text)
  const only = blocks[0]
  if (blocks.length === 1 && only?.type === "paragraph") return <Line tokens={only.inline} />
  return (
    <For each={blocks}>
      {(block) =>
        block.type === "paragraph" ? (
          <p>
            <Line tokens={block.inline} />
          </p>
        ) : (
          <ul>
            <For each={block.items}>
              {(item) => (
                <li>
                  <Line tokens={item} />
                </li>
              )}
            </For>
          </ul>
        )
      }
    </For>
  )
}

function Line(props: { tokens: Inline[] }) {
  return (
    <For each={props.tokens}>
      {(token) => {
        if (typeof token === "string") return token
        if (token.type === "code") return <code>{token.text}</code>
        if (token.type === "bold") return <b>{token.text}</b>
        return <a href={token.href}>{token.text}</a>
      }}
    </For>
  )
}
