// How a part of the page says what's coming, or what to do, while it has nothing else to show.
import type { ParentProps } from "solid-js";

export default function Hint(props: ParentProps) {
  return <p class="p-4 text-ink-muted">{props.children}</p>;
}
