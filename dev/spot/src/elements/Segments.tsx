// How a choice of one among a few looks, as UI SDK's segmented control draws it, within a faint
// line, as GitHub's and macOS's do, so that the row reads as one control.
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/solid/segmented-control";
import { For } from "solid-js";

export default function Segments<T extends string>(props: {
  label: string;
  options: readonly { value: T; name: string }[];
  value: T;
  onChoose: (value: T) => void;
}) {
  return (
    <SegmentedControl
      aria-label={props.label}
      class="rounded-panel"
      value={props.value}
      onValueChange={(value) => {
        const chosen = props.options.find((option) => option.value === value);
        if (chosen !== undefined) props.onChoose(chosen.value);
      }}
    >
      <SegmentedControlIndicator class="rounded-control border-rule" />
      <For each={props.options}>
        {(option) => (
          <SegmentedControlItem class="h-6 rounded-control px-2 text-small" value={option.value}>
            {option.name}
          </SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  );
}
