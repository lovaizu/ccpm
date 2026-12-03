// How an element of a file looks and acts as the user points at it and picks it for a comment, a
// line, a rendered block, a line of a rendered code block, or a cell of a rendered table alike: a
// faint glow on its frame under the mouse cursor, but where it rests on an element inside, its
// number in the margin, which picks it, as a press on it does where it ends no drag that selects
// text, and the pale mark while it's selected.
import type { ParentProps } from "solid-js";
import LineNumber from "./LineNumber";

/**
 * The kinds of element, each with its number placed its own way: `line`, a line of a file, its
 * number beside it in a row; `block`, a block of rendered Markdown, its number in the file's margin
 * and its corners rounded; `code`, a line of a rendered code block, its number in the file's margin,
 * square as a line is, and a line tall where it's empty; `cell`, a cell of a rendered table, with
 * no number, as it's a part of its row's line, filling its cell.
 */
type Kind = "line" | "block" | "code" | "cell";

// The frame of each kind. A line's glow reaches over the lines beside it, so the line lies above
// them, while the others stay unplaced, so that a number lies in the file's margin.
const FRAME: Record<Kind, string> = {
  line: "flex hover:relative hover:z-1",
  block: "rounded-control",
  code: "min-h-[1lh]",
  cell: "h-full",
};

// What holds the element's own content in each kind.
const CONTENT: Record<Kind, string> = {
  line: "flex-1 pr-4 whitespace-pre",
  block: "",
  code: "",
  cell: "h-full",
};

/**
 * Shows `children` as an element of the kind `kind`, `line` where it's not given, that comes from
 * `lines`, counted from 1, its number, as LineNumber shows it, placed as its kind places it: beside
 * it, or at the left of the nearest box placed around it, level with its top, as for an element
 * whose margin is the file's. A press on the number, or on `children` where it ends no drag that
 * selects text, so that such a drag leaves its text to copy, calls `onPick` with the event; a press
 * on an element inside `children` picks that one alone. While `selected` is true, it takes the
 * `mark` and its number the pink. Its frame carries `data-line` with `lines.start`, so what lies
 * beside the file finds where the element is.
 */
export default function Pickable(
  props: ParentProps<{
    lines: { start: number; end: number };
    selected: boolean;
    kind?: Kind;
    onPick: (event: MouseEvent) => void;
  }>,
) {
  const kind = () => props.kind ?? "line";
  return (
    <div
      class={[
        FRAME[kind()],
        // The glow shows on the element under the cursor alone, not on one that holds it.
        "[&:hover:not(:has([data-line]:hover))]:shadow-glow",
        { "bg-mark": props.selected },
      ]}
      data-line={props.lines.start}
    >
      {kind() === "cell" ? undefined : (
        <LineNumber
          class={kind() === "line" ? "shrink-0" : "absolute left-0"}
          lines={props.lines}
          selected={props.selected}
          onClick={(event) => props.onPick(event)}
        />
      )}
      <div
        class={["cursor-pointer", CONTENT[kind()]]}
        onClick={(event) => {
          event.stopPropagation();
          if (getSelection()?.isCollapsed !== false) props.onPick(event);
        }}
      >
        {props.children}
      </div>
    </div>
  );
}
