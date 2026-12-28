import { For, Show } from "solid-js";
import type { Run } from "./highlight";

export default function ColoredLine(props: { line: string; runs: Run[] | undefined }) {
  return (
    <Show when={props.runs} fallback={props.line}>
      {(runs) => <For each={runs()}>{(run) => <span style={run.style}>{run.text}</span>}</For>}
    </Show>
  );
}
