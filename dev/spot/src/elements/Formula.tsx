// How a formula of rendered Markdown shows: typeset by KaTeX, within its line or as a block of its
// own, as GitHub typesets math, or, where KaTeX can't read it, as its TeX under KaTeX's reason.
// KaTeX, its styles and its fonts are fetched only once a formula shows, as they're larger than the
// rest of the page, and its fonts come from spot's server, as the page loads nothing from other
// sites.
import { createEffect, createSignal, Show } from "solid-js";
import { t } from "../i18n/language";
import CodeBlock from "./CodeBlock";
import { untilStale, whyOf } from "./settled";

// KaTeX with its styles, fetched once a formula first shows.
let katex: Promise<typeof import("katex").default> | undefined;
function katexOf() {
  katex ??= Promise.all([import("katex"), import("katex/dist/katex.min.css")]).then(
    ([module]) => module.default,
  );
  return katex;
}

/**
 * Shows `tex`, a formula in TeX, typeset by KaTeX: as a block of its own where `block` is true, or
 * else within its line, and its TeX, muted, until KaTeX comes. Where KaTeX can't typeset it, as for
 * a formula with a mistake in it or KaTeX not loading from the server, shows its TeX as code under
 * a line that says why.
 */
export default function Formula(props: { tex: string; block: boolean }) {
  let host: HTMLSpanElement | undefined;
  const [shown, setShown] = createSignal<"typeset" | { why: string } | undefined>();
  createEffect(
    () => ({ tex: props.tex, block: props.block }),
    ({ tex, block }) => {
      setShown(undefined);
      // The formula may change again before KaTeX comes, which then comes too late to show.
      return untilStale(
        katexOf(),
        (typesetter) => {
          if (host === undefined) return;
          try {
            // KaTeX builds the formula's elements itself, and with `trust` off, as by default, it
            // makes no link and no style of the text's own, so nothing of the text runs.
            typesetter.render(tex, host, {
              displayMode: block,
              throwOnError: true,
              strict: "ignore",
            });
            setShown("typeset");
          } catch (error) {
            setShown({ why: whyOf(error) });
          }
        },
        (why) => setShown({ why }),
      );
    },
  );
  const why = () => {
    const now = shown();
    return typeof now === "object" ? now.why : undefined;
  };
  return (
    <>
      <span
        ref={(element) => (host = element)}
        class={props.block ? "block overflow-x-auto" : undefined}
        hidden={shown() !== "typeset"}
      />
      <Show when={shown() === undefined}>
        <code class="text-ink-muted">{props.tex}</code>
      </Show>
      <Show when={why()}>
        {(reason) => (
          <span class={props.block ? "flex flex-col gap-1" : undefined}>
            <span class="text-small text-danger">{t("markdown.formulaFailed", reason())}</span>
            {props.block ? <CodeBlock>{props.tex}</CodeBlock> : <code> {props.tex}</code>}
          </span>
        )}
      </Show>
    </>
  );
}
