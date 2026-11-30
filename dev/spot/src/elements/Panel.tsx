// How a raised surface looks, such as the comment form's card in the lane: a panel of a comic, its
// own background set apart from what lies beneath it by an ink outline and a hard shadow, with
// corners rounder than the controls in it, and the chrome's type in place of the code's.
import type { ParentProps } from "solid-js";

/** Shows `children` on a raised surface. */
export default function Panel(props: ParentProps) {
  return (
    <div class="rounded-panel border-2 border-ink bg-float p-4 font-sans text-body shadow-raised">
      {props.children}
    </div>
  );
}
