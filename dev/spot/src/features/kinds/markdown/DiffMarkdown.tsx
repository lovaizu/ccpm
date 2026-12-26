// How the page shows the diff of a Markdown file rendered, each block picked for a comment on its
// lines of its side, as a line of the unified diff is.
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { TranslationOf } from "../../../elements/Markdown";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";
import { MarkdownSheet, type PickedFile, PickedMarkdown } from "../../sheet/PickedMarkdown";
import type { RenderedDiff } from "./renderedDiff";

// The look of a block that the diff adds, removes, or rewrites: a bar at its left, in the sheet's
// padding, or, in an item of a list, left of the item's marker, so that the block's text stays where
// it would stand and the bar hides no marker. An added or a removed block takes a pale ground of its
// bar's hue too.
const CHANGE = "-ml-4 block border-l-4 pl-3 no-underline [li>&]:-ml-9 [li>&]:pl-8";

const REMOVED = "border-danger bg-danger/10";

// A rewritten block holds both added and removed words, so its bar takes neither of their hues.
const REWRITTEN = "border-input";

// A removed run among the items of a list, as an item that shows no marker of its own and counts
// no number of an ordered list: its own list lies with no indent, so that each removed item's
// marker and text stand where those of the items around it do.
const AMONG_ITEMS = "block list-none [&>del>div>ol]:pl-0 [&>del>div>ul]:pl-0";

/**
 * Each removed run carries `data-side="old"`, so that what lies beside the diff finds which side
 * each element is on.
 */
export default function DiffMarkdown(props: {
  path: string;
  text: string;
  shown: RenderedDiff;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
  translationOf: TranslationOf | undefined;
  file: PickedFile;
}) {
  const run = (text: string, look: string): JSX.Element => (
    <del data-side="old" class={[CHANGE, REMOVED, look]}>
      <PickedMarkdown
        path={props.path}
        text={text}
        side="old"
        selected={props.selected}
        onPick={props.onPick}
        translationOf={props.translationOf}
        file={props.file}
      />
    </del>
  );
  const removed = (line: number | undefined): JSX.Element => (
    <For each={props.shown.removedAt(line)}>{(text) => run(text, "mb-4")}</For>
  );
  return (
    <MarkdownSheet file={props.file}>
      <PickedMarkdown
        path={props.path}
        text={props.text}
        side="new"
        selected={props.selected}
        onPick={props.onPick}
        translationOf={props.translationOf}
        file={props.file}
        marking={(tree) => props.shown.markWordsIn(tree)}
        item={(startFrom1, item) => (
          <>
            <For each={props.shown.removedBeforeItem(startFrom1)}>
              {(text) => <li class={AMONG_ITEMS}>{run(text, "")}</li>}
            </For>
            {item()}
          </>
        )}
        around={(lines, block) => (
          <>
            {removed(lines.start)}
            {props.shown.isRewritten(lines) ? (
              <div class={[CHANGE, REWRITTEN]}>{block}</div>
            ) : props.shown.isAdded(lines) ? (
              <ins class={[CHANGE, "border-tip bg-tip/10"]}>{block}</ins>
            ) : (
              block
            )}
          </>
        )}
      />
      {removed(undefined)}
    </MarkdownSheet>
  );
}
