// How the page shows a Markdown file rendered: as a document, on a sheet of its own, as GitHub
// renders it; each leaf block, such as a paragraph, an item's text, a heading or a table, an
// element that the user points at and picks for a comment on the source lines it comes from, the
// first of them numbered in the margin; each line of a code block, colored by its language, an
// element of its own, numbered and picked as a line of the source view; each cell of a table an
// element of its own too; each Mermaid block drawn as its diagram, each formula typeset, each image
// of the repository shown, each link to a file of it opening that file, and the selected elements
// marked; and the same, on the sheet, for the rendered diff of a Markdown file, each pick on its
// side of the diff.
import type { JSX } from "@solidjs/web";
import type { Code } from "mdast";
import { createEffect, For, type ParentProps, Show } from "solid-js";
import CodeBlock from "../../elements/CodeBlock";
import Hint from "../../elements/Hint";
import { codeStartOf, drawingOf, type Leaf } from "../../elements/leaves";
import { namedIn } from "../../elements/links";
import Markdown, {
  type ShowCell,
  type ShowImage,
  type ShowItem,
  Unrendered,
} from "../../elements/Markdown";
import Pickable from "../../elements/Pickable";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import { headingOn, landed, useFileLinks } from "../../state/picked";
import ColoredLine from "./ColoredLine";
import FileImage from "./FileImage";
import { useRuns } from "./highlight";
import { linePicker } from "./linePick";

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
  const linesOf = linePicker();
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
              onPick={(event) => props.onPick(linesOf(number(), event.shiftKey, props.first))}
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
 * Shows `text`, Markdown of the file at `path`, rendered, each leaf block an element picked for a
 * comment, as FileMarkdown says, each pick on `side` of the pull request's diff where `side` is
 * given, and each element marked only where `selected` lies on that side too. Where `around` is
 * given, each leaf block shows as `around` gives it, given its lines and the block as it shows, and
 * where `item` is given, each item of a list shows as `item` gives it, as Markdown says.
 */
export function PickedMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
  side?: "old" | "new";
  around?: (lines: { start: number; end: number }, block: JSX.Element) => JSX.Element;
  item?: ShowItem;
}) {
  const files = useFileLinks();
  const pick = (range: LineRange) =>
    props.onPick(props.side === undefined ? range : { ...range, side: props.side });
  // The lines selected, where they lie on this side and on no cell.
  const onSide = () => (props.selected?.side === props.side ? props.selected : undefined);
  // Whether `range` lies in the lines selected, while they are on no cell.
  const isSelected = (range: LineRange) => {
    const selected = onSide();
    return (
      selected !== undefined &&
      selected.cell === undefined &&
      range.start <= selected.end &&
      range.end >= selected.start
    );
  };
  const codeOf = (code: Code): JSX.Element => (
    <>
      <Unrendered code={code} />
      <CodeLines
        language={code.lang ?? ""}
        code={code.value}
        first={codeStartOf(code, props.text)}
        isSelected={(line) => isSelected({ start: line, end: line })}
        onPick={pick}
      />
    </>
  );
  const image: ShowImage = (shown) => <FileImage {...shown} />;
  const cell: ShowCell = ({ line, column, header, text }, rendered) => (
    <Pickable
      kind="cell"
      lines={{ start: line, end: line }}
      selected={onSide()?.cell?.column === column && onSide()?.start === line}
      onPick={() => pick({ start: line, end: line, cell: { column, header, text } })}
    >
      {rendered()}
    </Pickable>
  );
  const block = (leaf: Leaf, rendered: () => JSX.Element): JSX.Element => {
    const range = { start: leaf.position?.start.line ?? 1, end: leaf.position?.end.line ?? 1 };
    const shown =
      leaf.type === "code" && drawingOf(leaf) === undefined ? (
        codeOf(leaf)
      ) : (
        <Pickable
          kind="block"
          lines={range}
          selected={isSelected(range)}
          onPick={() => pick(range)}
        >
          {rendered()}
        </Pickable>
      );
    return props.around === undefined ? shown : props.around(range, shown);
  };
  return (
    <Markdown
      text={props.text}
      look="document"
      path={props.path}
      leaf={block}
      item={props.item}
      cell={cell}
      image={image}
      files={files}
    />
  );
}

/**
 * Shows `children`, the rendered Markdown of the file at `path`, on a sheet of its own, with room
 * at its left for each element's number; once a link has asked for a heading of this file, the
 * page scrolls to it.
 */
export function MarkdownSheet(props: ParentProps<{ path: string }>) {
  let sheet: HTMLDivElement | undefined;
  createEffect(
    () => headingOn(props.path),
    (fragment) => {
      if (fragment === undefined) return;
      // Once the page has laid the file out.
      requestAnimationFrame(() => {
        if (sheet !== undefined) namedIn(sheet, fragment)?.scrollIntoView({ block: "start" });
        landed();
      });
    },
  );
  return (
    // Placed, so that each element's number lies in the margin at the sheet's left.
    <div class="relative py-6 pr-6 pl-14">
      <div
        ref={(element) => (sheet = element)}
        class="max-w-[60rem] rounded-panel border border-rule bg-sheet px-10 py-8"
      >
        {props.children}
      </div>
    </div>
  );
}

/**
 * Shows `text`, the Markdown file at `path`, rendered, as Markdown renders a document, on a sheet
 * of its own. Each leaf block shows as an element of its own, picked as Pickable picks an element,
 * its first source line's number in the margin left of the sheet, and marked where any of the lines
 * it comes from lies in `selected` and `selected` is on no cell. A pick of a block calls `onPick`
 * with the lines it comes from. A code block shows each line of its code as an element of its own,
 * its source line's number in the margin, marked where it lies in `selected`; a pick of one calls
 * `onPick` with that line alone, and with Shift held, with the lines from the one of that block
 * picked before to this one. A press on a table's cell, which shows no number, calls `onPick` with
 * its row's source line and the cell, as the table names it, and the cell alone is marked while
 * `selected` is on it; the table's number picks the whole table. Each element carries `data-line`
 * with its first line, so what lies beside the file finds where it is. A code block takes the
 * colors of the language that its info string names, as useRuns() of highlight.ts gives them, and
 * a Mermaid block or a block of math shows drawn, picked as a block. An image that names a file of
 * the repository, by a path from `path`'s folder or from the top, shows as FileImage shows it. A
 * link to a file of the repository opens it in the page, and once a link has asked for a heading
 * of this file, the page scrolls to it.
 */
export default function FileMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}) {
  return (
    <Show when={props.text.trim() !== ""} fallback={<Hint>{t("file.empty")}</Hint>}>
      <MarkdownSheet path={props.path}>
        <PickedMarkdown
          path={props.path}
          text={props.text}
          selected={props.selected}
          onPick={props.onPick}
        />
      </MarkdownSheet>
    </Show>
  );
}
