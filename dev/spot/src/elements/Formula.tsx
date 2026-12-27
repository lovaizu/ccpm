// How a formula of rendered Markdown shows, typeset by KaTeX, as GitHub typesets math. KaTeX, its
// styles and its fonts are fetched only once a formula shows, as they're larger than the rest of
// the page, and its fonts come from spot's server, as the page loads nothing from other sites.
import { createDeferred, Show } from "solid-js";
import { useWords } from "../i18n/words";
import CodeBlock from "./CodeBlock";
import { whyOf } from "./Failure";

let katex: Promise<typeof import("katex").default> | undefined;
function katexOf() {
  katex ??= Promise.all([import("katex"), import("katex/dist/katex.min.css")]).then(
    ([module]) => module.default,
  );
  return katex;
}

type Typeset = { formula: HTMLElement } | { why: string };

async function typesetOf(tex: string, block: boolean): Promise<Typeset> {
  try {
    const typesetter = await katexOf();
    const formula = document.createElement("span");
    if (block) formula.className = "block overflow-x-auto";
    // KaTeX builds the formula's elements itself, and with `trust` off, as by default, it makes no
    // link and no style of the text's own, so nothing of the text runs.
    typesetter.render(tex, formula, { displayMode: block, throwOnError: true, strict: "ignore" });
    return { formula };
  } catch (error) {
    return { why: whyOf(error) };
  }
}

export default function Formula(props: { tex: string; block: boolean }) {
  const t = useWords();
  const shown = createDeferred(() => typesetOf(props.tex, props.block), {
    loadingValue: undefined,
  });
  const formula = () => {
    const now = shown();
    return now !== undefined && "formula" in now ? now.formula : undefined;
  };
  const why = () => {
    const now = shown();
    return now !== undefined && "why" in now ? now.why : undefined;
  };
  return (
    <>
      {formula()}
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
