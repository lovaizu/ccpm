// How the page shows a file: its lines, each with its number, each an element that the user points
// at and picks for a comment, its code colored by its language, and the selected lines marked.
import { createEffect, createSignal, For, Show } from "solid-js";
import Hint from "../../elements/Hint";
import type { LineRange } from "../../state/feedback";
import { runsOf, type Run } from "./highlight";

/**
 * Shows `lines`, numbered from 1, with `selected` marked and a faint glow on the frame of the line
 * under the mouse cursor. A press on a line, its number or its text where no text is selected,
 * calls `onSelect` with that line alone; with Shift held, with the lines from the one pressed
 * before to this one. No line wraps: where one is wider than the place given, the lines scroll
 * sideways together. Each line's item carries `data-line` with its number, so what lies beside
 * the file finds where the line is. Each line's code takes the colors of the language that `path`
 * names, as runsOf() of highlight.ts reads it, once they come, and shows plain until then, or for
 * good where `path` names no language that it knows.
 */
export default function FileLines(props: {
  path: string;
  lines: string[];
  selected: LineRange | undefined;
  onSelect: (range: LineRange) => void;
}) {
  // The line that a press with Shift extends the selection from.
  let anchor = 1;
  const select = (line: number, extending: boolean) => {
    if (!extending) anchor = line;
    props.onSelect({ start: Math.min(anchor, line), end: Math.max(anchor, line) });
  };
  // The runs of the lines as last read, which a line takes only while its text is what they were read
  // from, so that a line that Claude Code changed shows plain until its new colors come, and the
  // lines that it left keep theirs meanwhile.
  const [runs, setRuns] = createSignal<Run[][] | undefined>();
  createEffect(
    () => ({ path: props.path, lines: props.lines }),
    ({ path, lines }) => {
      let current = true;
      void runsOf(path, lines).then((read) => {
        if (current) setRuns(read);
      });
      // The lines may change again before their colors come, which then come too late to show.
      return () => {
        current = false;
      };
    },
  );
  const runsAt = (index: number, line: string): Run[] | undefined => {
    const read = runs()?.[index];
    return read?.map((run) => run.text).join("") === line ? read : undefined;
  };
  const isSelected = (line: number) =>
    props.selected !== undefined && line >= props.selected.start && line <= props.selected.end;
  return (
    <Show when={props.lines.length > 0} fallback={<Hint>This file is empty.</Hint>}>
      {/* No line wraps, so a line wider than the pane scrolls sideways, and all the lines with it,
          each as wide as the widest, so its mark and glow reach across what scrolls into view. */}
      <div class="overflow-x-auto">
        <ol class="w-max min-w-full py-2 font-mono text-code">
          <For each={props.lines} keyed={false}>
            {(line, index) => {
              // Lines are counted from 1, as the comment names them.
              const number = index + 1;
              return (
                <li class="relative" data-line={number}>
                  {/* The glow reaches over the lines beside it, so the line lies above them. */}
                  <div
                    class={[
                      "flex hover:relative hover:z-1 hover:shadow-glow",
                      { "bg-mark": isSelected(number) },
                    ]}
                  >
                    {/* The numbers touch each other, so the focus ring lies inside the number, where
                        none beside it covers it, and on the spot's pink it takes on-spot, as DESIGN.md
                        says. */}
                    <button
                      type="button"
                      class={[
                        "w-14 shrink-0 pr-3 text-right select-none focus-visible:outline-2 focus-visible:-outline-offset-2",
                        isSelected(number)
                          ? "bg-spot font-semibold text-on-spot focus-visible:outline-on-spot"
                          : "text-ink-muted hover:text-ink focus-visible:outline-focus",
                      ]}
                      aria-label={`Line ${number}`}
                      aria-pressed={isSelected(number) ? "true" : "false"}
                      onClick={(event) => select(number, event.shiftKey)}
                    >
                      {number}
                    </button>
                    {/* A press that ends a drag over the text leaves its selection for copying. */}
                    <span
                      class="flex-1 cursor-pointer pr-4 whitespace-pre"
                      onClick={(event) => {
                        if (getSelection()?.isCollapsed !== false) select(number, event.shiftKey);
                      }}
                    >
                      <Show when={runsAt(index, line())} fallback={line()}>
                        {(read) => (
                          <For each={read()}>
                            {(run) => <span style={run.style}>{run.text}</span>}
                          </For>
                        )}
                      </Show>
                    </span>
                  </div>
                </li>
              );
            }}
          </For>
        </ol>
      </div>
    </Show>
  );
}
