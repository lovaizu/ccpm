// How the page shows a file: its lines, each with its number, each an element that the user points
// at and picks for a comment, its code colored by its language, and the selected lines marked.
import { For, Show } from "solid-js";
import Hint from "../../elements/Hint";
import Pickable from "../../elements/Pickable";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import ColoredLine from "./ColoredLine";
import { useRuns } from "./highlight";

/**
 * Shows `lines`, numbered from 1, each picked as Pickable picks an element, with `selected`
 * marked. A pick of a line calls `onPick` with that line alone; with Shift held, with the lines
 * from the one picked before to this one. No line wraps: where one is wider than the place given,
 * the lines scroll sideways together. Each line carries `data-line` with its number, so what lies
 * beside the file finds where the line is. Each line's code takes the colors and faces of the language
 * that `path` names, as useRuns() of highlight.ts gives them.
 */
export default function FileLines(props: {
  path: string;
  lines: string[];
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}) {
  // The line that a pick with Shift extends the selection from.
  let anchor = 1;
  const pick = (line: number, extending: boolean) => {
    if (!extending) anchor = line;
    props.onPick({ start: Math.min(anchor, line), end: Math.max(anchor, line) });
  };
  const runsAt = useRuns(
    () => props.path,
    () => props.lines,
  );
  const isSelected = (line: number) =>
    props.selected !== undefined && line >= props.selected.start && line <= props.selected.end;
  return (
    <Show when={props.lines.length > 0} fallback={<Hint>{t("file.empty")}</Hint>}>
      {/* No line wraps, so a line wider than the pane scrolls sideways, and all the lines with it,
          each as wide as the widest, so its mark and glow reach across what scrolls into view. */}
      <div class="overflow-x-auto">
        <ol class="w-max min-w-full py-2 font-mono text-code">
          <For each={props.lines} keyed={false}>
            {(line, index) => {
              // Lines are counted from 1, as the comment names them.
              const number = index + 1;
              return (
                <li class="relative">
                  <Pickable
                    lines={{ start: number, end: number }}
                    selected={isSelected(number)}
                    onPick={(event) => pick(number, event.shiftKey)}
                  >
                    <ColoredLine line={line()} runs={runsAt(index, line())} />
                  </Pickable>
                </li>
              );
            }}
          </For>
        </ol>
      </div>
    </Show>
  );
}
