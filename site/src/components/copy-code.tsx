import { createSignal, onCleanup, type JSX } from "solid-js"
import { useI18n } from "~/components/i18n"

/**
 * A command or setting to copy: the whole block is one button, and a click (or Enter or Space) puts its text on the
 * clipboard. "Copy" shows at the block's end on hover and focus, "Copied" for a moment after.
 */
export function CopyCode(props: { html?: string; text?: string; class?: string; children?: JSX.Element }) {
  const { t } = useI18n()
  const [copied, setCopied] = createSignal(false)
  let code!: HTMLElement
  let timer = 0
  onCleanup(() => clearTimeout(timer))
  const copy = async () => {
    await navigator.clipboard.writeText(props.text ?? code.textContent?.trim() ?? "")
    setCopied(true)
    clearTimeout(timer)
    timer = window.setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button type="button" class={`copy-code ${props.class ?? "code"}`} onClick={copy} data-copied={copied() ? "" : undefined}>
      {props.html === undefined ? <code ref={code}>{props.children}</code> : <code ref={code} innerHTML={props.html} />}
      <span data-slot="copy" aria-live="polite">
        {copied() ? t("copy.copied") : t("copy.copy")}
      </span>
    </button>
  )
}
