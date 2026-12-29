import type { ParentProps } from "solid-js";

export default function Bubble(props: ParentProps) {
  return (
    <p class="max-w-[80%] self-end rounded-bubble rounded-br-control bg-bubble px-3 py-2 break-words whitespace-pre-wrap">
      {props.children}
    </p>
  );
}
