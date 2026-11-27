import { onMount, Show, type JSX } from "solid-js"
import { useI18n } from "~/components/i18n"
import { chosenCopy, editing } from "./state"

/**
 * Copy that Design mode can swap or edit in place. In production it is the page's own children, unwrapped.
 * The id is `openmono.<id>`: the site is one page, and the ids keep the form they had with a page for each family.
 */
export function Copy(props: { id: string; children: JSX.Element }) {
  // Design mode's alternatives are English: a page in another language shows its own copy.
  if (!import.meta.env.DEV || useI18n().locale !== "en") return props.children
  const id = () => `openmono.${props.id}`
  return (
    <Show
      when={editing() !== id()}
      fallback={<Editable id={id()} />}
    >
      <span data-design-copy={id()}>{chosenCopy(id()) ?? props.children}</span>
    </Show>
  )
}

// The text being edited, set by mode.tsx before it switches the element to this field.
export let editStart = ""
export const setEditStart = (text: string) => (editStart = text)

function Editable(props: { id: string }) {
  let field!: HTMLSpanElement
  onMount(() => {
    field.textContent = editStart
    field.focus()
    getSelection()?.selectAllChildren(field)
  })
  return <span ref={field} data-design-copy={props.id} data-editing contenteditable="plaintext-only" spellcheck={false} />
}
