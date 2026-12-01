// How a card looks, such as the comment form's card and each thread's in the lane: its own
// background set apart from what lies beneath it by a 1px edge, with no shadow, its corners a step
// rounder than the controls in it, and the chrome's type in place of the code's.
import type { ParentProps } from "solid-js";

/**
 * The classes of a card's edge, background and corners, for a part of UI SDK that draws as a card,
 * such as an accordion's item.
 */
export const cardClass = "rounded-panel border border-rule bg-float";

/** Shows `children` on a card, 4 of the spacing scale in from its edges. */
export default function Card(props: ParentProps) {
  return <div class={[cardClass, "p-4 font-sans text-body"]}>{props.children}</div>;
}
