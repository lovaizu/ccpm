// How the page shows a Markdown file rendered: each leaf block, such as a paragraph, an item's text,
// a heading or a table, an element that the user points at and picks for a comment on the source
// lines it comes from, the first of them numbered in the margin; each line of a code block, colored
// by its language, an element of its own, numbered and picked as a line of the source view; each
// cell of a table an element of its own too; each Mermaid block drawn as its diagram, each image of
// the repository shown, and the selected elements marked.
import type { JSX } from "@solidjs/web";
import type { Code } from "mdast";
import { For, Show } from "solid-js";
import CodeBlock from "../../elements/CodeBlock";
import Diagram from "../../elements/Diagram";
import Hint from "../../elements/Hint";
import { codeStartOf, type Leaf } from "../../elements/leaves";
import Markdown, { type ShowCell, type ShowImage } from "../../elements/Markdown";
import Pickable from "../../elements/Pickable";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import ColoredLine from "./ColoredLine";
import { isDiagram } from "./element";
import FileImage from "./FileImage";
import { useRuns } from "./highlight";
import { imagePathOf } from "./image";

// The lines of a code block, the first on the line `first` of the file, colored by its language, as a
// file of that language is, by the name of a file in it, each picked as a line of the source view:
// alone, or, with Shift held, with the lines from the one of this block picked before.
function CodeLines(props: {
  language: string;
  code: string;
  first: number;
  isSelected: (line: number) => boolean;
  onPick: (range: LineRange) => void;
}) {
  const lines = () => props.code.split("\n");
  const runsAt = useRuns(() => `block.${props.language}`, lines);
  // The line that a pick with Shift extends the selection from, the block's first until one is
  // picked.
  let anchor: number | undefined;
  const pick = (line: number, extending: boolean) => {
    const from = extending ? (anchor ?? props.first) : line;
    anchor = from;
    props.onPick({ start: Math.min(from, line), end: Math.max(from, line) });
  };
  return (
    <CodeBlock>
      <For each={lines()} keyed={false}>
        {(line, index) => {
          const number = () => props.first + index;
          return (
            <Pickable
              kind="code"
              lines={{ start: number(), end: number() }}
              selected={props.isSelected(number())}
              onPick={(event) => pick(number(), event.shiftKey)}
            >
              <ColoredLine line={line()} runs={runsAt(index, line())} />
            </Pickable>
          );
        }}
      </For>
    </CodeBlock>
  );
}

/**
 * Shows `text`, the Markdown file at `path`, rendered. Each leaf block shows as an element of its
 * own, picked as Pickable picks an element, its first source line's number in the file's margin,
 * and marked where any of the lines it comes from lies in `selected` and `selected` is on no cell.
 * A pick of a block calls `onPick` with the lines it comes from. A code block shows each line of
 * its code as an element of its own, its source line's number in the margin, marked where it lies
 * in `selected`; a pick of one calls `onPick` with that line alone, and with Shift held, with the
 * lines from the one of that block picked before to this one. A press on a table's cell, which
 * shows no number, calls `onPick` with its row's source line and the cell, as the table names it,
 * and the cell alone is marked while `selected` is on it; the table's number picks the whole table.
 * Each element carries `data-line` with its first line, so what lies beside the file finds where it
 * is. A code block takes the colors of the language that its info string names, as useRuns() of
 * highlight.ts gives them, and a block of the language `mermaid` shows as its diagram, as Diagram
 * draws it, picked as a block. An image that names a file of the repository, by a path from
 * `path`'s folder or from the top, shows as FileImage shows it, and an image of another site as its
 * alt text.
 */
export default function FileMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}) {
  // Whether `range` lies in the lines selected, while they are on no cell.
  const isSelected = (range: LineRange) =>
    props.selected !== undefined &&
    props.selected.cell === undefined &&
    range.start <= props.selected.end &&
    range.end >= props.selected.start;
  const codeOf = (code: Code): JSX.Element => (
    <CodeLines
      language={code.lang ?? ""}
      code={code.value}
      first={codeStartOf(code, props.text)}
      isSelected={(line) => isSelected({ start: line, end: line })}
      onPick={(range) => props.onPick(range)}
    />
  );
  const image: ShowImage = ({ url, alt, title }) => {
    const found = imagePathOf(url, props.path);
    return found === undefined ? alt : <FileImage path={found} alt={alt} title={title} />;
  };
  const cell: ShowCell = ({ line, column, header, text }, rendered) => (
    <Pickable
      kind="cell"
      lines={{ start: line, end: line }}
      selected={props.selected?.cell?.column === column && props.selected.start === line}
      onPick={() => props.onPick({ start: line, end: line, cell: { column, header, text } })}
    >
      {rendered()}
    </Pickable>
  );
  const block = (leaf: Leaf, rendered: () => JSX.Element): JSX.Element => {
    if (leaf.type === "code" && !isDiagram(leaf)) return codeOf(leaf);
    const range = { start: leaf.position?.start.line ?? 1, end: leaf.position?.end.line ?? 1 };
    return (
      <Pickable
        kind="block"
        lines={range}
        selected={isSelected(range)}
        onPick={() => props.onPick(range)}
      >
        {leaf.type === "code" ? (
          <Diagram source={leaf.value} label={t("file.diagram", props.path)} />
        ) : (
          rendered()
        )}
      </Pickable>
    );
  };
  return (
    <Show when={props.text.trim() !== ""} fallback={<Hint>{t("file.empty")}</Hint>}>
      {/* Placed, so that each element's number lies in the margin at its left. */}
      <div class="relative py-2 pr-4 pl-14 font-sans text-body">
        <Markdown text={props.text} leaf={block} cell={cell} image={image} />
      </div>
    </Show>
  );
}
