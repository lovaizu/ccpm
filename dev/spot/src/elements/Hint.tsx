// How a part of the page says what's coming, or what to do, while it has nothing else to show.
import type { ParentProps } from "solid-js";

/** Shows `children` as a quiet line in the place of what the part will show. */
export default function Hint(props: ParentProps) {
  return <p class="p-4 text-ink-muted">{props.children}</p>;
}
