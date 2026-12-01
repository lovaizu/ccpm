// How the page shows a Markdown file rendered: each leaf block, such as a paragraph, an item's text,
// a heading or a code block, an element that the user points at and picks for a comment on the
// source lines it comes from, the first of them numbered in the margin, the code colored by its
// language, each Mermaid block drawn as its diagram, and the selected blocks marked.
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import Diagram from "../../elements/Diagram";
import Hint from "../../elements/Hint";
import Markdown, { type Leaf } from "../../elements/Markdown";
import type { LineRange } from "../../state/feedback";
import { useRuns } from "./highlight";

// A code block colored by its language, as a file of that language is, by the name of a file in it.
function CodeBlock(props: { language: string; code: string }) {
  const lines = () => props.code.split("\n");
  const runsAt = useRuns(() => `block.${props.language}`, lines);
  return (
    <pre class="overflow-x-auto rounded-control bg-hover p-2 font-mono text-code">
      <code class="bg-transparent p-0">
        <For each={lines()}>
          {(line, index) => (
            <>
              {index() > 0 ? "\n" : undefined}
              <Show when={runsAt(index(), line)} fallback={line}>
                {(read) => (
                  <For each={read()}>{(run) => <span style={run.style}>{run.text}</span>}</For>
                )}
              </Show>
            </>
          )}
        </For>
      </code>
    </pre>
  );
}

/**
 * Shows `text`, the Markdown file at `path`, rendered. Each leaf block shows as an element of its
 * own, with a faint glow on its frame under the mouse cursor, its first source line's number in the
 * margin, named `Line 5` or `Lines 5-9` by the lines it comes from, and marked where any of those
 * lines lies in `selected`. A press on a block's number, or on the block where no text is
 * selected, calls `onSelect` with the lines it comes from. Each block's element carries
 * `data-line` with its last line, so what lies beside the file finds where the block is. A code
 * block takes the colors of the language that its info string names, as useRuns() of highlight.ts
 * gives them, and a block of the language `mermaid` shows as its diagram, as Diagram draws it.
 */
export default function FileMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onSelect: (range: LineRange) => void;
}) {
  const isSelected = (range: LineRange) =>
    props.selected !== undefined &&
    range.start <= props.selected.end &&
    range.end >= props.selected.start;
  const content = (leaf: Leaf, rendered: () => JSX.Element): JSX.Element => {
    if (leaf.type !== "code") return rendered();
    if (leaf.lang === "mermaid") {
      return <Diagram source={leaf.value} label={`A Mermaid diagram of ${props.path}`} />;
    }
    return <CodeBlock language={leaf.lang ?? ""} code={leaf.value} />;
  };
  const block = (leaf: Leaf, rendered: () => JSX.Element): JSX.Element => {
    const range = { start: leaf.position?.start.line ?? 1, end: leaf.position?.end.line ?? 1 };
    return (
      <div
        class={["rounded-control hover:shadow-glow", { "bg-mark": isSelected(range) }]}
        data-line={range.end}
      >
        {/* Only `left` set, it lies at the margin of the file, level with the block's top. */}
        <button
          type="button"
          class={[
            "absolute left-0 w-14 pr-3 text-right font-mono text-code select-none focus-visible:outline-2 focus-visible:-outline-offset-2",
            isSelected(range)
              ? "bg-spot font-semibold text-on-spot focus-visible:outline-on-spot"
              : "text-ink-muted hover:text-ink focus-visible:outline-focus",
          ]}
          aria-label={
            range.start === range.end ? `Line ${range.start}` : `Lines ${range.start}-${range.end}`
          }
          aria-pressed={isSelected(range) ? "true" : "false"}
          onClick={() => props.onSelect(range)}
        >
          {range.start}
        </button>
        {/* A press that ends a drag over the text leaves its selection for copying. */}
        <div
          class="cursor-pointer"
          onClick={() => {
            if (getSelection()?.isCollapsed !== false) props.onSelect(range);
          }}
        >
          {content(leaf, rendered)}
        </div>
      </div>
    );
  };
  return (
    <Show when={props.text.trim() !== ""} fallback={<Hint>This file is empty.</Hint>}>
      <div class="relative py-2 pr-4 pl-14 font-sans text-body">
        <Markdown text={props.text} leaf={block} />
      </div>
    </Show>
  );
}
