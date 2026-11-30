// How the page shows a file: its lines, each with its number, which picks the lines a comment is
// on, and the selected lines marked.
import type { ParentProps } from "solid-js";
import { For, Show } from "solid-js";
import type { Lines } from "../../state/feedback";

/**
 * Shows `lines`, numbered from 1, with `selected` marked and `children`, such as the comment's
 * form, under the last selected line. A press on a line's number calls `onSelect` with that line
 * alone; with Shift held, with the lines from the one pressed before to this one.
 */
export default function FileLines(
  props: ParentProps<{
    lines: string[];
    selected: Lines | undefined;
    onSelect: (lines: Lines) => void;
  }>,
) {
  // The line that a press with Shift extends the selection from.
  let anchor = 1;
  const select = (line: number, extending: boolean) => {
    if (!extending) anchor = line;
    props.onSelect({ start: Math.min(anchor, line), end: Math.max(anchor, line) });
  };
  const isSelected = (line: number) =>
    props.selected !== undefined && line >= props.selected.start && line <= props.selected.end;
  return (
    <Show
      when={props.lines.length > 0}
      fallback={<p class="p-4 text-sm text-zinc-500">This file is empty.</p>}
    >
      <ol class="py-2 font-mono text-sm leading-6">
        <For each={props.lines} keyed={false}>
          {(line, index) => (
            <li>
              <div class={["flex", { "bg-amber-100 dark:bg-amber-900/40": isSelected(index + 1) }]}>
                <button
                  type="button"
                  class="w-14 shrink-0 pr-3 text-right text-zinc-400 select-none hover:text-zinc-900 dark:hover:text-zinc-100"
                  aria-label={`Line ${index + 1}`}
                  aria-pressed={isSelected(index + 1) ? "true" : "false"}
                  onClick={(event) => select(index + 1, event.shiftKey)}
                >
                  {index + 1}
                </button>
                <span class="flex-1 pr-4 break-all whitespace-pre-wrap">{line()}</span>
              </div>
              <Show when={props.selected?.end === index + 1}>{props.children}</Show>
            </li>
          )}
        </For>
      </ol>
    </Show>
  );
}
