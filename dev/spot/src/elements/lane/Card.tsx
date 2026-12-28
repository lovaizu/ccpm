import type { ParentProps } from "solid-js";

export const cardClass = "rounded-panel border border-rule bg-float";

export default function Card(props: ParentProps) {
  return <div class={[cardClass, "p-4 font-sans text-body"]}>{props.children}</div>;
}
