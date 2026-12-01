import { createEffect, createSignal, createUniqueId, For, on, type JSX } from "solid-js"
import { useI18n } from "~/components/i18n"
import { Rich } from "~/components/rich"
import type { Question } from "~/content/faq"

/**
 * The questions at the foot of a page, as on opencode.ai: the title in the first column, the questions beside it.
 * The questions and their answers are in src/content/faq.ts, which the page's Markdown reads too.
 */
export function Faq(props: { questions: Question[] }) {
  const { t } = useI18n()
  return (
    <section class="faq" aria-labelledby="faq">
      <h2 id="faq">{t("faq.title")}</h2>
      <ul data-component="faq">
        <For each={props.questions}>
          {([question, answer]) => (
            <li>
              <Item title={question}>
                <Rich text={answer} />
              </Item>
            </li>
          )}
        </For>
      </ul>
    </section>
  )
}

/**
 * A row that opens its panel, after opencode.ai's FAQ question (services/site/src/component/faq.tsx). A closed panel
 * is `hidden="until-found"`, so it is in the HTML and find-in-page opens it. The panel's height is a transition
 * (app.css), so a second click turns it back from where it is; it stays shown until the closing transition ends. `open` sets the state when it changes;
 * a click toggles it.
 */
export function Item(props: { title: string; open?: boolean; children: JSX.Element }) {
  const id = createUniqueId()
  const [open, setOpen] = createSignal(props.open ?? false)
  const [closing, setClosing] = createSignal(false)
  let panel: HTMLDivElement | undefined

  // Not deferred: a parent that sets `open` in onMount does so before this effect first runs.
  createEffect(on(() => props.open ?? false, setOpen))

  createEffect(
    on(
      open,
      (isOpen) => {
        if (!panel) return
        if (isOpen) return setClosing(false)
        setClosing(true)
        // With reduced motion there is no transition, and so no end to wait for.
        if (getComputedStyle(panel).transitionDuration.split(",").every((value) => parseFloat(value) === 0)) setClosing(false)
      },
      { defer: true },
    ),
  )

  const state = () => (open() ? { "data-expanded": "" } : { "data-closed": "" })
  return (
    <div data-slot="faq-item" {...state()}>
      <button
        type="button"
        id={`${id}-question`}
        data-slot="faq-question"
        aria-expanded={open() ? "true" : "false"}
        aria-controls={`${id}-answer`}
        onClick={() => setOpen(!open())}
        {...state()}
      >
        {props.title}
      </button>
      <div
        ref={panel}
        id={`${id}-answer`}
        role="region"
        aria-labelledby={`${id}-question`}
        data-slot="faq-answer"
        // An attribute, so the server writes "until-found" (the hidden property would make it plain hidden).
        {...({ "attr:hidden": open() || closing() ? undefined : "until-found" } as object)}
        on:beforematch={() => setOpen(true)}
        onTransitionEnd={(event) =>
          event.target === panel && event.propertyName === "grid-template-rows" && !open() && setClosing(false)
        }
        {...state()}
      >
        <div data-slot="faq-answer-inner">{props.children}</div>
      </div>
    </div>
  )
}
