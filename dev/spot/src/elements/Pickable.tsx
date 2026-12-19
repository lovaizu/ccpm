// How an element of a file looks and acts as the user points at it and picks it for a comment, a
// line, a rendered block, a line of a rendered code block, or a cell of a rendered table alike.
import type { ParentProps } from "solid-js";
import LineNumber from "./LineNumber";

/** A `cell` of a rendered table takes no number, as it's a part of its row's line. */
type Kind = "line" | "block" | "code" | "cell";

// The frame of each kind. A line's glow reaches over the lines beside it, so the line lies above
// them, while the others stay unplaced, so that a number lies in the file's margin.
const FRAME: Record<Kind, string> = {
  line: "flex hover:relative hover:z-1",
  block: "rounded-control",
  code: "min-h-[1lh]",
  cell: "h-full",
};

const CONTENT: Record<Kind, string> = {
  line: "flex-1 pr-4 whitespace-pre",
  block: "",
  code: "",
  cell: "h-full",
};

/**
 * A press that ends a drag selecting text picks nothing, so that the drag leaves its text to copy.
 * The frame carries `data-line`, so what lies beside the file finds where the element is.
 */
export default function Pickable(
  props: ParentProps<{
    linesFrom1: { start: number; end: number };
    jsonPath?: string;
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
      data-line={props.linesFrom1.start}
    >
      {kind() === "cell" ? undefined : (
        <LineNumber
          class={kind() === "line" ? "shrink-0" : "absolute left-0"}
          linesFrom1={props.linesFrom1}
          selected={props.selected}
          onClick={(event) => props.onPick(event)}
        />
      )}
      <div
        class={["cursor-pointer", CONTENT[kind()]]}
        data-start={props.linesFrom1.start}
        data-end={props.linesFrom1.end}
        // TODO(rn@ccpm): data-json-path from jsonPath, so that a selection in the element names it.
        onClick={(event) => {
          if (getSelection()?.isCollapsed === false) return;
          event.stopPropagation();
          props.onPick(event);
        }}
      >
        {props.children}
      </div>
    </div>
  );
}
