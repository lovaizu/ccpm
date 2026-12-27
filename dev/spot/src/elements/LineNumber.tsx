// How the number in a file's margin looks, of a line or of a rendered block.
import type { JSX } from "@solidjs/web";
import { useWords } from "../i18n/words";

export default function LineNumber(props: {
  linesFrom1: { start: number; end: number };
  selected: boolean;
  onClick: (event: MouseEvent) => void;
  class: string;
}): JSX.Element {
  const t = useWords();
  return (
    // The numbers touch each other, so the focus ring lies inside the number, where none beside it
    // covers it, and on the spot's pink it takes on-spot, as DESIGN.md says.
    <button
      type="button"
      class={[
        props.class,
        "w-14 pr-3 text-right font-mono text-code select-none focus-visible:outline-2 focus-visible:-outline-offset-2",
        props.selected
          ? "bg-spot font-semibold text-on-spot focus-visible:outline-on-spot"
          : "text-ink-muted hover:text-ink focus-visible:outline-focus",
      ]}
      aria-label={
        props.linesFrom1.start === props.linesFrom1.end
          ? t("file.line", props.linesFrom1.start)
          : t("file.lines", props.linesFrom1.start, props.linesFrom1.end)
      }
      aria-pressed={props.selected ? "true" : "false"}
      onClick={(event) => props.onClick(event)}
    >
      {props.linesFrom1.start}
    </button>
  );
}
