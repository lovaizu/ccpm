// How a choice of one of a few options looks: the options side by side in a pill, the chosen one
// outlined in ink, an outline that slides to the next choice, as UI SDK's segmented control does.
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/solid/segmented-control";
import { For } from "solid-js";

/**
 * Shows `options`, named together by `label` to screen readers, each by its `label`, the one whose
 * value is `value` chosen, or none where it's undefined. A press on another option, or an arrow key
 * on the focused one, calls `onChoose` with its value; `value` changes only as the caller changes it.
 */
export default function Choice<T extends string>(props: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChoose: (value: T) => void;
}) {
  return (
    <SegmentedControl
      aria-label={props.label}
      class="rounded-full border-rule bg-hover"
      value={props.value ?? null}
      onValueChange={(value) => {
        const chosen = props.options.find((option) => option.value === value);
        if (chosen !== undefined) props.onChoose(chosen.value);
      }}
    >
      <SegmentedControlIndicator class="rounded-full border-2 border-ink bg-raised transition-[left,width] duration-200 data-[activation-direction=none]:transition-none motion-reduce:transition-none" />
      <For each={props.options}>
        {(option) => (
          <SegmentedControlItem
            class="rounded-full font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            value={option.value}
          >
            {option.label}
          </SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  );
}
