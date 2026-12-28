import type { ParentProps } from "solid-js";

export default function Hint(props: ParentProps) {
  return <p class="p-4 text-ink-muted">{props.children}</p>;
}
