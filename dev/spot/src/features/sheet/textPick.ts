// What a mouse selection of text on a view of a file names for a comment on the words that the user
// selected: its lines, its text, and the part of a JSON file that holds it.
import type { LineRange } from "../../../../../plugins/spot/contract/thread";

export type Frame = {
  element: Element;
  lines: Pick<LineRange, "start" | "end" | "side" | "jsonPath">;
};

export type Selected = { range: AbstractRange; backward: boolean };

export function selectedOf(selection: Selection): Selected | undefined {
  if (selection.rangeCount === 0) return undefined;
  const range = selection.getRangeAt(0);
  const backward =
    range.startContainer !== selection.anchorNode || range.startOffset !== selection.anchorOffset;
  return { range, backward };
}

export function framesIn(root: ParentNode, onDiff: boolean): Frame[] {
  return [...root.querySelectorAll<HTMLElement>("[data-start]")].map((element) => {
    const side = element.closest('[data-side="old"]') === null ? "new" : "old";
    const jsonPath = element.dataset.jsonPath;
    return {
      element,
      lines: {
        start: Number(element.dataset.start),
        end: Number(element.dataset.end),
        ...(onDiff && { side }),
        ...(jsonPath !== undefined && { jsonPath }),
      },
    };
  });
}

// With no line break at its end, as @pierre/diffs draws an empty line as one.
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

export function linesSelected(
  selected: Selected,
  frames: Frame[],
): (LineRange & { text: string }) | undefined {
  const [first] = frames;
  if (first === undefined) return undefined;
  const range = liveOf(selected.range, first.element);
  const reached = frames.filter((frame) => range.intersectsNode(frame.element));
  // The innermost frames alone, so that a selection in a cell of a table names the cell's line, not
  // the table's.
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
  const jsonPath = holderOf(reached, counted)?.lines.jsonPath;
  return {
    start: Math.min(...named.map((frame) => frame.lines.start)),
    end: Math.max(...named.map((frame) => frame.lines.end)),
    ...(side !== undefined && { side }),
    ...(jsonPath !== undefined && { jsonPath }),
    text: counted.map((frame) => frame.text).join("\n"),
  };
}

// The innermost frame that holds every frame counted, so that words selected across two parts of a
// JSON file name the part that holds both.
function holderOf(reached: Frame[], counted: Frame[]): Frame | undefined {
  const holders = reached.filter((frame) =>
    counted.every((part) => frame.element.contains(part.element)),
  );
  return holders.find(
    (frame) => !holders.some((other) => other !== frame && frame.element.contains(other.element)),
  );
}
