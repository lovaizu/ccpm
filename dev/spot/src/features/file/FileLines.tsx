import { For, Show } from "solid-js";
import Hint from "../../elements/Hint";
import Pickable from "../../elements/picking/Pickable";
import { useWords } from "../../i18n/words";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import ColoredLine from "../sheet/ColoredLine";
import { useTokens } from "../sheet/highlight";
import { linePicker } from "../sheet/linePick";

export default function FileLines(props: {
  path: string;
  lines: string[];
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}) {
  const t = useWords();
  const linesOf = linePicker();
  const tokensAt = useTokens(
    () => props.path,
    () => props.lines,
  );
  const isSelected = (line: number) =>
    props.selected !== undefined && line >= props.selected.start && line <= props.selected.end;
  return (
    <Show when={props.lines.length > 0} fallback={<Hint>{t("file.empty")}</Hint>}>
      <div class="overflow-x-auto">
        <ol class="w-max min-w-full py-2 font-mono text-code">
          <For each={props.lines} keyed={false}>
            {(line, index) => {
              const number = index + 1;
              return (
                <li class="relative">
                  <Pickable
                    linesFrom1={{ start: number, end: number }}
                    selected={isSelected(number)}
                    onPick={(event) => props.onPick(linesOf(number, event.shiftKey, 1))}
                  >
                    <ColoredLine line={line()} tokens={tokensAt(index, line())} />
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
