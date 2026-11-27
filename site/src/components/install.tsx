import { For, Show } from "solid-js"
import { Item } from "~/components/faq"
import { CopyCode } from "~/components/copy-code"
import { Rich } from "~/components/rich"
import type { Platform } from "~/content/install"

/**
 * Install, laid out as the FAQ: the title in the first column, a row for each platform beside it
 * that opens its numbered steps, each with its command or setting. Every row starts closed and
 * `hidden="until-found"`, so find-in-page reaches them. The platforms and their steps are in src/content/install.ts,
 * which the page's Markdown reads too.
 */
export function Install(props: { id: string; title: string; platforms: Platform[] }) {
  return (
    <section class="faq install" aria-labelledby={props.id}>
      <div class="install-head">
        <h2 id={props.id}>{props.title}</h2>
      </div>
      <ul data-component="faq">
        <For each={props.platforms}>
          {(platform) => (
            <li>
              <Item title={platform.name}>
                <ol data-choices={platform.choices ? "" : undefined}>
                  <For each={platform.steps}>
                    {(step) => (
                      <li>
                        <p>
                          <Rich text={step.text} />
                        </p>
                        <Show when={step.code}>
                          {(code) => <CopyCode html={code()} />}
                        </Show>
                      </li>
                    )}
                  </For>
                </ol>
              </Item>
            </li>
          )}
        </For>
      </ul>
    </section>
  )
}
