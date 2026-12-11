// Which lines of a file, and which of its text, a mouse selection of text on a view of the file
// names, for a comment on the words that the user selected.
import type { LineRange } from "../../state/feedback";

/**
 * An element of a view of a file that shows lines of it: `element`, and `lines`, the first and the
 * last, counted from 1, with their side of the pull request's diff where they're lines of the diff.
 */
export type Frame = { element: Element; lines: Pick<LineRange, "start" | "end" | "side"> };

/**
 * A mouse selection of text: `range`, the part of the page that it covers, and `backward`, true
 * where the user dragged it from its end up to its start.
 */
export type Selected = { range: AbstractRange; backward: boolean };

/**
 * Gives the selection that `selection`, the browser's selection of the page, holds, or undefined
 * where it holds none.
 */
export function selectedOf(selection: Selection): Selected | undefined {
  if (selection.rangeCount === 0) return undefined;
  const range = selection.getRangeAt(0);
  const backward =
    range.startContainer !== selection.anchorNode || range.startOffset !== selection.anchorOffset;
  return { range, backward };
}

/**
 * Gives each element within `root` that Pickable of elements/Pickable.tsx shows, in their order on
 * the page, with its lines: on the old side of the diff where `onDiff` is true and the element lies
 * in a removed run, as DiffMarkdown marks it with `data-side="old"`, on the new side where `onDiff`
 * is true otherwise, and on no side where `onDiff` is false.
 */
export function framesIn(root: ParentNode, onDiff: boolean): Frame[] {
  return [...root.querySelectorAll<HTMLElement>("[data-start]")].map((element) => {
    const side = element.closest('[data-side="old"]') === null ? "new" : "old";
    return {
      element,
      lines: {
        start: Number(element.dataset.start),
        end: Number(element.dataset.end),
        ...(onDiff && { side }),
      },
    };
  });
}

// The text of `frame` that `range` covers, as a frame in the range's start or end holds only a part
// of it in the selection, with no line break at its end, as @pierre/diffs draws an empty line as
// one.
function textIn(frame: Element, range: Range): string {
  const part = frame.ownerDocument.createRange();
  part.selectNodeContents(frame);
  if (part.compareBoundaryPoints(Range.START_TO_START, range) < 0) {
    part.setStart(range.startContainer, range.startOffset);
  }
  if (part.compareBoundaryPoints(Range.END_TO_END, range) > 0) {
    part.setEnd(range.endContainer, range.endOffset);
  }
  return part.toString().replace(/\n$/, "");
}

// A selection in the diff's shadow tree comes as a StaticRange, from getComposedRanges(), which
// can't tell the nodes it meets, so its bounds are taken into a Range of the frames' document.
function liveOf(range: AbstractRange, frame: Element): Range {
  const live = frame.ownerDocument.createRange();
  live.setStart(range.startContainer, range.startOffset);
  live.setEnd(range.endContainer, range.endOffset);
  return live;
}

/**
 * Gives the lines that `selected` spans among `frames`, from the first line of the first frame to
 * the last line of the last, with `text`, the text that it selected of each, one frame's on each line
 * in their order, a blank one between them kept. A frame counts where the selection reaches into it
 * and into no frame within it, so that a selection in a cell of a table names the cell's line, not
 * the table's, and where it lies between the first and the last frame of which the selection holds
 * more than white space. Where the frames counted lie on both sides of the diff, only those on the
 * side of the frame that the drag started in name the lines, the first one, or the last where
 * `selected.backward` is true, while `text` keeps the text of all. Gives undefined where the
 * selection holds more than white space of no frame, as a selection in the file's header alone.
 */
export function linesSelected(
  selected: Selected,
  frames: Frame[],
): (LineRange & { text: string }) | undefined {
  const [first] = frames;
  if (first === undefined) return undefined;
  const range = liveOf(selected.range, first.element);
  const reached = frames.filter((frame) => range.intersectsNode(frame.element));
  const parts = reached
    .filter(
      (frame) => !reached.some((other) => other !== frame && frame.element.contains(other.element)),
    )
    .map((frame) => ({ ...frame, text: textIn(frame.element, range) }));
  const holds = (part: { text: string }) => part.text.trim() !== "";
  const counted = parts.slice(parts.findIndex(holds), parts.findLastIndex(holds) + 1);
  const start = selected.backward ? counted.at(-1) : counted[0];
  if (start === undefined) return undefined;
  const side = start.lines.side;
  const named = counted.filter((frame) => frame.lines.side === side);
  return {
    start: Math.min(...named.map((frame) => frame.lines.start)),
    end: Math.max(...named.map((frame) => frame.lines.end)),
    ...(side !== undefined && { side }),
    text: counted.map((frame) => frame.text).join("\n"),
  };
}
