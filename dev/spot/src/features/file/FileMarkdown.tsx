// How the page shows a Markdown file rendered: each leaf block, such as a paragraph, an item's text,
// a heading or a code block, an element that the user points at and picks for a comment on the
// source lines it comes from, the first of them numbered in the margin, the code colored by its
// language, each Mermaid block drawn as its diagram, and the selected blocks marked.
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import CodeBlock from "../../elements/CodeBlock";
import Diagram from "../../elements/Diagram";
import Hint from "../../elements/Hint";
import type { Leaf } from "../../elements/leaves";
import Markdown from "../../elements/Markdown";
import Pickable from "../../elements/Pickable";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import ColoredLine from "./ColoredLine";
import { useRuns } from "./highlight";

// A code block colored by its language, as a file of that language is, by the name of a file in it.
function ColoredCode(props: { language: string; code: string }) {
  const lines = () => props.code.split("\n");
  const runsAt = useRuns(() => `block.${props.language}`, lines);
  return (
    <CodeBlock>
      <For each={lines()}>
        {(line, index) => (
          <>
            {index() > 0 ? "\n" : undefined}
            <ColoredLine line={line} runs={runsAt(index(), line)} />
          </>
        )}
      </For>
    </CodeBlock>
  );
}

/**
 * Shows `text`, the Markdown file at `path`, rendered. Each leaf block shows as an element of its
 * own, picked as Pickable picks an element, its first source line's number in the file's margin,
 * and marked where any of the lines it comes from lies in `selected`. A pick of a block calls
 * `onPick` with the lines it comes from. Each block carries `data-line` with its last line, so
 * what lies beside the file finds where the block is. A code
 * block takes the colors of the language that its info string names, as useRuns() of highlight.ts
 * gives them, and a block of the language `mermaid` shows as its diagram, as Diagram draws it.
 */
export default function FileMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}) {
  const isSelected = (range: LineRange) =>
    props.selected !== undefined &&
    range.start <= props.selected.end &&
    range.end >= props.selected.start;
  const content = (leaf: Leaf, rendered: () => JSX.Element): JSX.Element => {
    if (leaf.type !== "code") return rendered();
    if (leaf.lang === "mermaid") {
      return <Diagram source={leaf.value} label={t("file.diagram", props.path)} />;
    }
    return <ColoredCode language={leaf.lang ?? ""} code={leaf.value} />;
  };
  const block = (leaf: Leaf, rendered: () => JSX.Element): JSX.Element => {
    const range = { start: leaf.position?.start.line ?? 1, end: leaf.position?.end.line ?? 1 };
    return (
      <Pickable
        lines={range}
        selected={isSelected(range)}
        inMargin
        onPick={() => props.onPick(range)}
      >
        {content(leaf, rendered)}
      </Pickable>
    );
  };
  return (
    <Show when={props.text.trim() !== ""} fallback={<Hint>{t("file.empty")}</Hint>}>
      {/* Placed, so that each block's number lies in the margin at its left. */}
      <div class="relative py-2 pr-4 pl-14 font-sans text-body">
        <Markdown text={props.text} leaf={block} />
      </div>
    </Show>
  );
}
