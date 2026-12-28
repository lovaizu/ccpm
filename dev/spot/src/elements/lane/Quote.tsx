import { classOf } from "../markdownView/looks";

export default function Quote(props: { text: string }) {
  return (
    <blockquote
      class={[
        classOf("blockquote", "compact"),
        "max-h-32 overflow-y-auto break-words whitespace-pre-wrap",
      ]}
    >
      {props.text}
    </blockquote>
  );
}
