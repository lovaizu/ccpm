// How a part of the page shows that work goes on whose end it can't foresee.
import { Progress, ProgressLabel, ProgressTrack } from "@ui-sdk/solid/progress";

/** `inherits` is for a label that stays the word of what holds it, such as a button's. */
export default function Spinner(props: { label: string; inherits?: boolean }) {
  return (
    // As wide as its label, where UI SDK's progress takes the width of a bar.
    <Progress
      value={null}
      class={[
        "flex w-auto min-w-0 items-center gap-2",
        props.inherits === true ? "text-inherit" : "text-ink-muted",
      ]}
    >
      <ProgressTrack class="size-4 shrink-0 rounded-full border-2 border-rule border-t-ink-muted border-r-ink-muted motion-safe:animate-spin" />
      <ProgressLabel class={props.inherits === true ? "text-[length:inherit]" : undefined}>
        {props.label}
      </ProgressLabel>
    </Progress>
  );
}
