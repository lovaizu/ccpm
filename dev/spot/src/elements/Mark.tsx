// How the mark beside an element that has threads looks: a round sticker of a speech bubble with the
// count of the element's threads, in the spot's pink, as Medium shows the responses beside a
// paragraph, which opens the element's threads, and a dot where one of them has an answer that the
// user hasn't seen.
import { Show } from "solid-js";
import Dot from "./Dot";

/**
 * A button showing a speech bubble and `count`, named by `label` to screen readers, filled with the
 * spot's pink while `pressed` is true and outlined in it otherwise, with a dot at its corner while
 * `unseen` is true. `onClick` runs on a press.
 */
export default function Mark(props: {
  count: number;
  label: string;
  pressed: boolean;
  unseen: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      class={[
        "relative flex items-center gap-1 rounded-full border-2 border-spot px-1.5 font-sans text-body leading-5 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:translate-y-px",
        props.pressed ? "bg-spot text-on-spot" : "bg-sheet text-spot hover:bg-mark",
      ]}
      aria-label={props.label}
      aria-pressed={props.pressed ? "true" : "false"}
      onClick={() => props.onClick()}
    >
      <svg
        viewBox="0 0 16 16"
        class="size-4"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z" />
      </svg>
      {props.count}
      <Show when={props.unseen}>
        {/* The dot sits on the sticker's corner, ringed in the sheet so it stands apart from it. */}
        <span class="absolute -top-1 -right-1 rounded-full border-2 border-sheet">
          <Dot />
        </span>
      </Show>
    </button>
  );
}
