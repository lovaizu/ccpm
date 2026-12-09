// How the page shows the diff of a Markdown file rendered: the file in the working tree rendered as
// Local mode renders it, each block that the diff adds to marked as added, and before each, the
// blocks that the diff removes in its place, rendered from the file where the branch left the base
// branch and marked as removed; each block picked for a comment on its lines of its side, as a line
// of the unified diff is.
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { LineRange } from "../../state/feedback";
import { MarkdownSheet, PickedMarkdown } from "../file/FileMarkdown";
import type { RenderedDiff } from "./renderedDiff";

// The look of a block that the diff adds or removes: a bar of its hue at its left, in the sheet's
// padding, so that the block's text stays where it would stand, and a pale ground of the hue.
const CHANGE = "-ml-4 block border-l-4 pl-3 no-underline";

/**
 * Shows the diff of the Markdown file at `path` rendered, on a sheet of its own, from `text`, its
 * whole text in the working tree, and `shown`, its rendered diff, as renderedDiffOf() of
 * renderedDiff.ts lays it out. Each block of `text` shows as FileMarkdown of the file shows it, as
 * `<ins>` where `shown` says that the diff adds any of its lines. Before each, and after the last,
 * each run of removed blocks that `shown` lays there shows as `<del>`, its elements numbered by
 * their lines of the old side.
 * A pick of an element calls `onPick` with its lines and its side, `old` for a removed block and
 * `new` for any other, and an element is marked where `selected` lies on its lines of its side.
 * Each element carries `data-line` with its first line, and each removed run `data-side="old"`, so
 * what lies beside the diff finds where each element is.
 */
export default function DiffMarkdown(props: {
  path: string;
  text: string;
  shown: RenderedDiff;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}) {
  const removed = (line: number | undefined): JSX.Element => (
    <For each={props.shown.removedAt(line)}>
      {(text) => (
        <del data-side="old" class={[CHANGE, "mb-4 border-danger bg-danger/10"]}>
          <PickedMarkdown
            path={props.path}
            text={text}
            side="old"
            selected={props.selected}
            onPick={props.onPick}
          />
        </del>
      )}
    </For>
  );
  return (
    <MarkdownSheet path={props.path}>
      <PickedMarkdown
        path={props.path}
        text={props.text}
        side="new"
        selected={props.selected}
        onPick={props.onPick}
        around={(lines, block) => (
          <>
            {removed(lines.start)}
            {props.shown.isAdded(lines) ? (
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
