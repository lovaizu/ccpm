// How a part of the page shows that work goes on whose end it can't foresee.
import { Progress, ProgressLabel, ProgressTrack } from "@ui-sdk/solid/progress";

/** `inheritsColor` is for a label that stays the word of what holds it, such as a button's. */
export default function Spinner(props: { label: string; inheritsColor?: boolean }) {
  return (
    // As wide as its label, where UI SDK's progress takes the width of a bar. Clipped, as the corners
    // of the turning ring's square would bring a scrollbar to what holds it. The label takes its
    // holder's size, as UI SDK's own smaller one would shift what lies below as the work ends.
    <Progress
      value={null}
      class={[
        "flex w-auto min-w-0 items-center gap-2 overflow-clip",
        props.inheritsColor === true ? "text-inherit" : "text-ink-muted",
      ]}
    >
      <ProgressTrack class="size-4 shrink-0 rounded-full border-2 border-rule border-t-ink-muted border-r-ink-muted motion-safe:animate-spin" />
      <ProgressLabel class="text-[length:inherit]">{props.label}</ProgressLabel>
    </Progress>
  );
}
