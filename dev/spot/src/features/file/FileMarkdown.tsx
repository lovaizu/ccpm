// How the page shows a Markdown file rendered, as a document on a sheet of its own, its prose in the
// page's language once the developer asks for it, each leaf block, each line of a code block, and each table cell an element that
// the user picks for a comment on the source lines it comes from.
import type { JSX } from "@solidjs/web";
import type { Code } from "mdast";
import { createEffect, For, type ParentProps, Show } from "solid-js";
import CodeBlock from "../../elements/CodeBlock";
import Hint from "../../elements/Hint";
import { codeStartOf, drawingOf, type Leaf, linesOf } from "../../elements/leaves";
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
import { translatorOf } from "../../state/translations";
import ColoredLine from "./ColoredLine";
import FileImage from "./FileImage";
import { useRuns } from "./highlight";
import { linePicker } from "./linePick";

// Colored as a file of the language is, by the name of a file in it.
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
 * Shows `text`, Markdown of the file at `path`, rendered: where `translated` is true, the words of
 * each paragraph and heading in the page's language once Haiku has translated them, where the
 * file's prose is written in the other language, as translatorOf() of state/translations.ts says,
 * and where it's false, as written, none of them going to Haiku. Each leaf block an element picked
 * for a comment on the lines that it comes from, as FileMarkdown says, each pick on `side` of the
 * pull request's diff where `side` is given, and each element marked only where `selected` lies on
 * that side too. Where `around` is given, each leaf block shows as `around` gives it, given its lines
 * and the block as it shows, and where `item` is given, each item of a list shows as `item` gives
 * it, as Markdown says.
 */
export function PickedMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
  translated: boolean;
  side?: "old" | "new";
  around?: (lines: { start: number; end: number }, block: JSX.Element) => JSX.Element;
  item?: ShowItem;
}) {
  const files = useFileLinks();
  const pick = (range: LineRange) =>
    props.onPick(props.side === undefined ? range : { ...range, side: props.side });
  const onSide = () => (props.selected?.side === props.side ? props.selected : undefined);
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
    const range = linesOf(leaf);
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
      translating={
        props.translated ? (prose: string[]) => translatorOf(prose, "markdown") : undefined
      }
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
 * Shows `text`, the Markdown file at `path`, rendered on a sheet of its own, its prose in the page's
 * language where `translated` is true, or as written where it's false, as PickedMarkdown says. Each leaf block, each line of a code block's code, and each
 * table cell is an element that a press picks, calling `onPick` with the source lines it comes
 * from, a cell's with the cell, and a line of code's, with Shift held, with the lines from the one
 * of that block picked before. Each element is marked where `selected` holds its lines, a cell only
 * where `selected` is on it, and carries `data-line` with its first line, so that what lies beside
 * the file finds where it is.
 */
export default function FileMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
  translated: boolean;
}) {
  return (
    <Show when={props.text.trim() !== ""} fallback={<Hint>{t("file.empty")}</Hint>}>
      <MarkdownSheet path={props.path}>
        <PickedMarkdown
          path={props.path}
          text={props.text}
          selected={props.selected}
          onPick={props.onPick}
          translated={props.translated}
        />
      </MarkdownSheet>
    </Show>
  );
}
