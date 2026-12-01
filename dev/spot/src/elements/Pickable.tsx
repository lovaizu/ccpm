// How an element of a file looks and acts as the user points at it and picks it for a comment, a
// line or a rendered block alike: a faint glow on its frame under the mouse cursor, its number in
// the margin, which picks it, as a press on it does where it ends no drag that selects text, and
// the pale mark while it's selected.
import type { ParentProps } from "solid-js";
import LineNumber from "./LineNumber";

/**
 * Shows `children` as an element that comes from `lines`, counted from 1, its number, as LineNumber
 * shows it, beside it in a row, or, where `inMargin` is true, at the left of the nearest box placed
 * around it, level with its top, as for a block whose margin is the file's. A press on the number,
 * or on `children` where it ends no drag that selects text, so that such a drag leaves its text to
 * copy, calls `onPick` with the event. While `selected` is true, it takes the `mark` and its number
 * the pink. Its frame carries `data-line` with `lines.end`, so what lies beside the file finds where
 * the element is.
 */
export default function Pickable(
  props: ParentProps<{
    lines: { start: number; end: number };
    selected: boolean;
    inMargin?: boolean;
    onPick: (event: MouseEvent) => void;
  }>,
) {
  const inMargin = () => props.inMargin === true;
  return (
    <div
      class={[
        // A line's glow reaches over the lines beside it, so the line lies above them, while a
        // block stays unplaced, so that its number lies in the file's margin.
        inMargin()
          ? "rounded-control hover:shadow-glow"
          : "flex hover:relative hover:z-1 hover:shadow-glow",
        { "bg-mark": props.selected },
      ]}
      data-line={props.lines.end}
    >
      <LineNumber
        class={inMargin() ? "absolute left-0" : "shrink-0"}
        lines={props.lines}
        selected={props.selected}
        onClick={(event) => props.onPick(event)}
      />
      <div
        class={["cursor-pointer", { "flex-1 pr-4 whitespace-pre": !inMargin() }]}
        onClick={(event) => {
          if (getSelection()?.isCollapsed !== false) props.onPick(event);
        }}
      >
        {props.children}
      </div>
    </div>
  );
}
