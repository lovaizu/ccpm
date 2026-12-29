import { For, Show } from "solid-js";
import type { Token } from "./highlight";

export default function ColoredLine(props: { line: string; tokens: Token[] | undefined }) {
  return (
    <Show when={props.tokens} fallback={props.line}>
      {(tokens) => (
        <For each={tokens()}>{(token) => <span style={token.style}>{token.text}</span>}</For>
      )}
    </Show>
  );
}
