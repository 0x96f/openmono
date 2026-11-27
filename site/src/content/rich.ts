/**
 * The copy in src/content is written once, as a small subset of Markdown: paragraphs, `- ` lists, **bold**, `code`
 * and [links](href). The pages draw it as elements (components/rich.tsx) and script/agents.ts writes it into the
 * Markdown pages, so both say the same thing. A line break inside a paragraph or a list item is a space.
 */
export type Inline = string | { type: "code"; text: string } | { type: "bold"; text: string } | { type: "link"; text: string; href: string }
export type Block = { type: "paragraph"; inline: Inline[] } | { type: "list"; items: Inline[][] }

export function parse(text: string): Block[] {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((block): Block => {
      const lines = block.split("\n").map((line) => line.trim())
      if (!lines[0]?.startsWith("- ")) return { type: "paragraph", inline: inline(lines.join(" ")) }
      const items = lines.reduce<string[]>(
        (items, line) => (line.startsWith("- ") ? [...items, line.slice(2)] : [...items.slice(0, -1), `${items.at(-1)} ${line}`]),
        [],
      )
      return { type: "list", items: items.map(inline) }
    })
}

function inline(text: string): Inline[] {
  const tokens: Inline[] = []
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g
  let end = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index > end) tokens.push(text.slice(end, match.index))
    if (match[1] !== undefined) tokens.push({ type: "code", text: match[1] })
    else if (match[2] !== undefined) tokens.push({ type: "bold", text: match[2] })
    else tokens.push({ type: "link", text: match[3]!, href: match[4]! })
    end = match.index + match[0].length
  }
  if (end < text.length) tokens.push(text.slice(end))
  return tokens
}

/** The same copy as Markdown, each paragraph and list item on one line. `link` rewrites the addresses. */
export function markdown(text: string, link: (href: string) => string = (href) => href) {
  const line = (tokens: Inline[]) =>
    tokens
      .map((token) => {
        if (typeof token === "string") return token
        if (token.type === "code") return `\`${token.text}\``
        if (token.type === "bold") return `**${token.text}**`
        return `[${token.text}](${link(token.href)})`
      })
      .join("")
  return parse(text)
    .map((block) => (block.type === "paragraph" ? line(block.inline) : block.items.map((item) => `- ${line(item)}`).join("\n")))
    .join("\n\n")
}

/** The copy as plain text, for the tests. */
export const plain = (text: string) =>
  parse(text)
    .flatMap((block) => (block.type === "paragraph" ? [block.inline] : block.items))
    .map((tokens) => tokens.map((token) => (typeof token === "string" ? token : token.text)).join(""))
    .join("\n")
