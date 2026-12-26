// How the page shows a file by its lines, each an element that the user points at and picks for a
// comment.
import { For, Show } from "solid-js";
import Hint from "../../elements/Hint";
import Pickable from "../../elements/Pickable";
import { useWords } from "../../i18n/words";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import ColoredLine from "../sheet/ColoredLine";
import { useRuns } from "../sheet/highlight";
import { linePicker } from "../sheet/linePick";

export default function FileLines(props: {
  path: string;
  lines: string[];
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}) {
  const t = useWords();
  const linesOf = linePicker();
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
                    linesFrom1={{ start: number, end: number }}
                    selected={isSelected(number)}
                    onPick={(event) => props.onPick(linesOf(number, event.shiftKey, 1))}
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
