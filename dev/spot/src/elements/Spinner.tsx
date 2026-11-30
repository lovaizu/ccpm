// How a part of the page shows that work goes on whose end it can't foresee: a ring that turns, with
// no percentage, which stands still where the user's system asks for less motion.
import { Progress, ProgressLabel, ProgressTrack } from "@ui-sdk/solid/progress";

/**
 * Shows a turning ring with `label` beside it, as a progress bar with no value, which screen
 * readers name by `label`.
 */
export default function Spinner(props: { label: string }) {
  return (
    <Progress value={null} class="flex items-center gap-2 text-ink-muted">
      <ProgressTrack class="size-4 shrink-0 rounded-full border-2 border-rule border-t-ink-muted border-r-ink-muted motion-safe:animate-spin" />
      <ProgressLabel>{props.label}</ProgressLabel>
    </Progress>
  );
}
