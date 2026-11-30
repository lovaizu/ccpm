// How the mark beside an element that has threads looks: a speech bubble with the count of the
// element's threads, in the blue pencil, as Medium shows the responses beside a paragraph, which
// opens the element's threads, and a dot where one of them has an answer that the user hasn't seen.
import { Show } from "solid-js";

/**
 * A button showing a speech bubble and `count`, named by `label` to screen readers, filled with the
 * blue pencil while `pressed` is true and drawn in it otherwise, with a dot at its corner while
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
        "relative flex items-center gap-1 rounded-control px-1 font-sans text-body leading-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
        props.pressed ? "bg-pencil text-on-pencil" : "text-pencil hover:bg-mark",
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
        stroke-width="1.5"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z" />
      </svg>
      {props.count}
      <Show when={props.unseen}>
        <span
          class={[
            "absolute -top-0.5 -right-0.5 size-2 rounded-full",
            props.pressed ? "bg-on-pencil" : "bg-pencil",
          ]}
          aria-hidden="true"
        />
      </Show>
    </button>
  );
}
