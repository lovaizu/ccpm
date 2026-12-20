// How a part of the page shows that work goes on whose end it can't foresee.
import { Progress, ProgressLabel, ProgressTrack } from "@ui-sdk/solid/progress";

export default function Spinner(props: { label: string }) {
  return (
    // As wide as its label, where UI SDK's progress takes the width of a bar.
    <Progress value={null} class="flex w-auto min-w-0 items-center gap-2 text-ink-muted">
      <ProgressTrack class="size-4 shrink-0 rounded-full border-2 border-rule border-t-ink-muted border-r-ink-muted motion-safe:animate-spin" />
      <ProgressLabel>{props.label}</ProgressLabel>
    </Progress>
  );
}
