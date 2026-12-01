// How a line of code shows once its language colors it: each run of it in its color and face.
import { For, Show } from "solid-js";
import type { Run } from "./highlight";

/** Shows `line` as `runs`, its runs as useRuns() of highlight.ts gives them, or plain without. */
export default function ColoredLine(props: { line: string; runs: Run[] | undefined }) {
  return (
    <Show when={props.runs} fallback={props.line}>
      {(runs) => <For each={runs()}>{(run) => <span style={run.style}>{run.text}</span>}</For>}
    </Show>
  );
}
