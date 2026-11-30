// How a surface that floats over the file looks, such as the comment form's: raised, with a shadow,
// corners rounder than the controls in it, and the chrome's type in place of the code's.
import type { ParentProps } from "solid-js";

/** Shows `children` on a surface raised over the file. */
export default function Panel(props: ParentProps) {
  return (
    <div class="rounded-panel border border-rule bg-raised p-2 font-sans text-body shadow-raised">
      {props.children}
    </div>
  );
}
