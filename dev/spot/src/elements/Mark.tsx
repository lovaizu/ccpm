// How the mark of a closed thread looks on the element it's about: a small tag of the blue pencil,
// as an editor's mark in the margin, which opens the thread.
import type { ParentProps } from "solid-js";

/**
 * A small button showing `children`, named by `label` to screen readers, filled with the blue
 * pencil while `pressed` is true and outlined in it otherwise. `onClick` runs on a press.
 */
export default function Mark(
  props: ParentProps<{ label: string; pressed: boolean; onClick: () => void }>,
) {
  return (
    <button
      type="button"
      class={[
        "rounded-control border border-pencil px-1.5 font-sans text-body leading-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
        props.pressed ? "bg-pencil text-on-pencil" : "bg-raised text-pencil hover:bg-mark",
      ]}
      aria-label={props.label}
      aria-pressed={props.pressed ? "true" : "false"}
      onClick={() => props.onClick()}
    >
      {props.children}
    </button>
  );
}
