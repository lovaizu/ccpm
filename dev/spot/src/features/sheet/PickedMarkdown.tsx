// How rendered Markdown shows with each of its parts a place that the user picks for a comment on
// the part's lines, and the sheet that a file read as a document lies on.
import type { JSX } from "@solidjs/web";
import type { Code, Root } from "mdast";
import { createEffect, For, onSettled, type ParentProps } from "solid-js";
import CodeBlock from "../../elements/CodeBlock";
import FileImage from "../../elements/FileImage";
import { codeStartFrom1Of, drawingOf, type Leaf, linesFrom1Of } from "../../elements/leaves";
import { namedIn } from "../../elements/links";
import Markdown, {
  type ShowCell,
  type ShowImage,
  type ShowItem,
  type TranslationOf,
  Unrendered,
} from "../../elements/Markdown";
import Pickable from "../../elements/Pickable";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import ColoredLine from "./ColoredLine";
import { useRuns } from "./highlight";
import { linePicker } from "./linePick";
import type { OpenFile } from "./open";

export type PickedFile = Pick<OpenFile, "links" | "image" | "heading" | "onLanded">;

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
  translationOf: TranslationOf | undefined;
  side?: "old" | "new";
  around?: (lines: { start: number; end: number }, block: JSX.Element) => JSX.Element;
  item?: ShowItem;
  marking?: (tree: Root) => void;
  file: PickedFile;
}) {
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
  const image: ShowImage = (shown) => <FileImage {...shown} read={props.file.image} />;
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
      files={props.file.links}
      translationOf={props.translationOf}
    />
  );
}

export function MarkdownSheet(
  props: ParentProps<{ file: Pick<OpenFile, "heading" | "onLanded"> }>,
) {
  let sheet: HTMLDivElement | undefined;
  createEffect(
    () => props.file.heading(),
    (fragment) => {
      if (fragment === undefined) return;
      onSettled(() => {
        if (sheet !== undefined) namedIn(sheet, fragment)?.scrollIntoView({ block: "start" });
        props.file.onLanded();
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
