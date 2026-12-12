// How the page shows a Markdown file rendered, as a document on a sheet of its own, its prose in the
// page's language once the developer asks for it, each leaf block, each line of a code block, and
// each table cell an element that the user picks for a comment on the source lines it comes from.
import type { JSX } from "@solidjs/web";
import type { Code, Root } from "mdast";
import { createEffect, For, type ParentProps, Show } from "solid-js";
import CodeBlock from "../../elements/CodeBlock";
import Hint from "../../elements/Hint";
import { codeStartFrom1Of, drawingOf, type Leaf, linesFrom1Of } from "../../elements/leaves";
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
              linesFrom1={{ start: number(), end: number() }}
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

export function PickedMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
  translated: boolean;
  side?: "old" | "new";
  around?: (lines: { start: number; end: number }, block: JSX.Element) => JSX.Element;
  item?: ShowItem;
  marking?: (tree: Root) => void;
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
        first={codeStartFrom1Of(code, props.text)}
        isSelected={(line) => isSelected({ start: line, end: line })}
        onPick={pick}
      />
    </>
  );
  const image: ShowImage = (shown) => <FileImage {...shown} />;
  const cell: ShowCell = ({ lineFrom1, columnFrom1, header, text }, rendered) => (
    <Pickable
      kind="cell"
      linesFrom1={{ start: lineFrom1, end: lineFrom1 }}
      selected={onSide()?.cell?.column === columnFrom1 && onSide()?.start === lineFrom1}
      onPick={() =>
        pick({
          start: lineFrom1,
          end: lineFrom1,
          cell: { column: columnFrom1, header, text },
        })
      }
    >
      {rendered()}
    </Pickable>
  );
  const block = (leaf: Leaf, rendered: () => JSX.Element): JSX.Element => {
    const range = linesFrom1Of(leaf);
    const shown =
      leaf.type === "code" && drawingOf(leaf) === undefined ? (
        codeOf(leaf)
      ) : (
        <Pickable
          kind="block"
          linesFrom1={range}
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
      marking={props.marking}
      cell={cell}
      image={image}
      files={files}
      translating={
        props.translated ? (prose: string[]) => translatorOf(prose, "markdown") : undefined
      }
    />
  );
}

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
        class="rounded-panel border border-rule bg-sheet px-10 py-8"
      >
        {props.children}
      </div>
    </div>
  );
}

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
