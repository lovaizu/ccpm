// How the page shows a file: its lines, each with its number, which picks the lines a comment is
// on, and the selected lines marked.
import type { ParentProps } from "solid-js";
import { For, Show } from "solid-js";
import Hint from "../../elements/Hint";
import type { LineRange } from "../../state/feedback";

/**
 * Shows `lines`, numbered from 1, with `selected` marked and `children`, such as the comment's
 * form, under the last selected line. A press on a line's number calls `onSelect` with that line
 * alone; with Shift held, with the lines from the one pressed before to this one.
 */
export default function FileLines(
  props: ParentProps<{
    lines: string[];
    selected: LineRange | undefined;
    onSelect: (range: LineRange) => void;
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
    <Show when={props.lines.length > 0} fallback={<Hint>This file is empty.</Hint>}>
      <ol class="py-2 font-mono text-code">
        <For each={props.lines} keyed={false}>
          {(line, index) => {
            // Lines are counted from 1, as the comment names them.
            const number = index + 1;
            return (
              <li>
                <div class={["flex", { "bg-mark": isSelected(number) }]}>
                  <button
                    type="button"
                    class={[
                      "w-14 shrink-0 pr-3 text-right select-none focus-visible:outline-4 focus-visible:outline-focus",
                      isSelected(number)
                        ? "bg-pencil font-semibold text-on-pencil"
                        : "text-ink-muted hover:text-ink",
                    ]}
                    aria-label={`Line ${number}`}
                    aria-pressed={isSelected(number) ? "true" : "false"}
                    onClick={(event) => select(number, event.shiftKey)}
                  >
                    {number}
                  </button>
                  <span class="flex-1 pr-4 break-all whitespace-pre-wrap">{line()}</span>
                </div>
                <Show when={props.selected?.end === number}>{props.children}</Show>
              </li>
            );
          }}
        </For>
      </ol>
    </Show>
  );
}
