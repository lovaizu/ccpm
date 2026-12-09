// How a choice of one among a few looks: a row of its options, in the small size, the one chosen
// raised on the gray of hover, as UI SDK's segmented control draws it, within the faint line and
// lifted by a slight shadow, as GitHub's and macOS's segmented controls draw it, so the row reads as
// one control. The option's corners are a control's, and the track's a step rounder, a card's.
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/solid/segmented-control";
import { For } from "solid-js";

/**
 * Shows `options`, each its `value` named by its `name`, in their order, `value` chosen, the row
 * named `label` to screen readers. A press on another option, or an arrow key on the row, calls
 * `onChoose` with its value.
 */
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
        if (value !== null) props.onChoose(value as T);
      }}
    >
      <SegmentedControlIndicator class="rounded-control border-rule shadow-lift" />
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
