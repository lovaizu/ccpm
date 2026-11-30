// How a surface that floats over the file looks, such as the comment form's: a panel of a comic, its
// own background set apart from the file beneath it by an ink outline and a hard shadow, with
// corners rounder than the controls in it, and the chrome's type in place of the code's.
import type { ParentProps } from "solid-js";

/** Shows `children` on a surface raised over the file. */
export default function Panel(props: ParentProps) {
  return (
    <div class="rounded-panel border-2 border-ink bg-float p-3 font-sans text-body shadow-raised">
      {props.children}
    </div>
  );
}
