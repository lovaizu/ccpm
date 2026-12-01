// How a message of the user's own looks in a thread: a bubble at the right in the grays, with no
// edge, its corner at the bottom right squared as its tail, on the side the user writes from.
import type { ParentProps } from "solid-js";

/** Shows `children`, its lines broken as written, in a bubble at the right of its column. */
export default function Bubble(props: ParentProps) {
  return (
    <p class="max-w-[80%] self-end rounded-bubble rounded-br-control bg-bubble px-3 py-2 break-words whitespace-pre-wrap">
      {props.children}
    </p>
  );
}
