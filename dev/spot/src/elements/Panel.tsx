// How a card looks, such as the comment form's card in the lane: its own background set apart from
// what lies beneath it by a 1px edge, with no shadow, its corners a step rounder than the controls
// in it, and the chrome's type in place of the code's.
import type { ParentProps } from "solid-js";

/** Shows `children` on a card. */
export default function Panel(props: ParentProps) {
  return (
    <div class="rounded-panel border border-rule bg-float p-4 font-sans text-body">
      {props.children}
    </div>
  );
}
