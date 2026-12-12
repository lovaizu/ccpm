// How a card looks, such as the comment form's card and each thread's in the lane.
import type { ParentProps } from "solid-js";

/** For a part of UI SDK that draws as a card, such as an accordion's item. */
export const cardClass = "rounded-panel border border-rule bg-float";

export default function Card(props: ParentProps) {
  return <div class={[cardClass, "p-4 font-sans text-body"]}>{props.children}</div>;
}
