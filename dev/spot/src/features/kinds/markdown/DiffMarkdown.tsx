import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { TranslationOf } from "../../../elements/markdownView/Markdown";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";
import { MarkdownSheet, type PickedFile, PickedMarkdown } from "../../sheet/PickedMarkdown";
import type { RenderedDiff } from "./renderedDiff";

const CHANGE = "-ml-4 block border-l-4 pl-3 no-underline [li>&]:-ml-9 [li>&]:pl-8";

const REMOVED = "border-danger bg-danger/10";

const REWRITTEN = "border-input";

const AMONG_ITEMS = "block list-none [&>del>div>ol]:pl-0 [&>del>div>ul]:pl-0";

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
