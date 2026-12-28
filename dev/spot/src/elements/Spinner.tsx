import { Progress, ProgressLabel, ProgressTrack } from "@ui-sdk/solid/progress";

export default function Spinner(props: { label: string; inheritsColor?: boolean }) {
  return (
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
