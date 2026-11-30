// How a message of the user's own looks in a thread: a comic's balloon at the right, outlined in ink,
// its tail at its bottom right, on the side the user writes from.
import type { ParentProps } from "solid-js";

/** Shows `children`, its lines broken as written, in a balloon at the right of its column. */
export default function Bubble(props: ParentProps) {
  // The tail is a square turned on its corner, its center just below the balloon's edge: its lower
  // half, outlined on the two sides that face down, hangs below the balloon, and its upper half, in
  // the balloon's color, covers the balloon's outline where the tail meets it.
  return (
    <p class="relative max-w-[80%] self-end rounded-bubble border-2 border-ink bg-bubble px-3 py-2 break-words whitespace-pre-wrap after:absolute after:right-5 after:-bottom-[7px] after:size-3 after:rotate-45 after:border-r-2 after:border-b-2 after:border-ink after:bg-bubble">
      {props.children}
    </p>
  );
}
