// How the text that a comment asks about looks beside the comment, in its form and in its thread:
// as a quote in Claude Code's answers looks, so that the developer reads it as the words quoted.
import { classOf } from "./prose";

/**
 * Shows `text` as a quote, its lines broken as written, scrolling within a few lines' height where
 * it runs longer.
 */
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
