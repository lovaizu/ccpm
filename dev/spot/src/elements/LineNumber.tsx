// How the number in a file's margin looks, of a line or of a rendered block: in the code's face,
// right-aligned in the margin's width, muted, and, while selected, bold on the spot's pink.
import type { JSX } from "@solidjs/web";
import { t } from "../i18n/language";

/**
 * A button showing `lines.start`, the first of the lines, counted from 1, that its element comes
 * from, named `Line 5` or `Lines 5-9`, in the language in use, to screen readers, and pressed while
 * `selected`. `onPress` runs on a press, with its event. `class` places it in the margin.
 */
export default function LineNumber(props: {
  lines: { start: number; end: number };
  selected: boolean;
  onPress: (event: MouseEvent) => void;
  class: string;
}): JSX.Element {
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
        props.lines.start === props.lines.end
          ? t("file.line", props.lines.start)
          : t("file.lines", props.lines.start, props.lines.end)
      }
      aria-pressed={props.selected ? "true" : "false"}
      onClick={(event) => props.onPress(event)}
    >
      {props.lines.start}
    </button>
  );
}
