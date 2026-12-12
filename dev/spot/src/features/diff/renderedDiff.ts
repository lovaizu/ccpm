// Which blocks the diff of a Markdown file shows rendered, in their order down the page, and which
// of them a comment or a thread on lines of a side lies beside.
import type { Nodes } from "mdast";
import { type Leaf, linesOf, treeOf } from "../../elements/leaves";
import type { LineRange } from "../../state/feedback";
import type { Diff } from "../../state/pullRequest";
import { elementsOf, leavesShownIn, markedOf } from "../file/element";
import { countOn, type Hunk, hunksOf, isOn, wholeSidesOf } from "./patch";

type Sides = { old: string; new: string };

/** `at` is the line that the element's frame carries as `data-line`. */
export type DiffElement = {
  side: "old" | "new";
  lines: { start: number; end: number };
  at: number;
};

type Start = { line: number; column: number };

/**
 * `removedAt` takes the first line of a block of the new side, or undefined for the blocks removed
 * after the last one. `removedBeforeItem` stands apart from `removedAt`, so that a removed item
 * shows among the items of its list, not inside the next one. Each text keeps its blocks' line
 * numbers of the old side, and drops the indent that its lines share, so that an item nested deep
 * reads as an item.
 */
export type RenderedDiff = {
  removedAt: (line: number | undefined) => string[];
  removedBeforeItem: (start: Start) => string[];
  isAdded: (lines: { start: number; end: number }) => boolean;
  elements: DiffElement[];
};

export function sidesOfDiff(diff: Diff): Sides | undefined {
  return diff.sides ?? wholeSidesOf(diff.diff);
}

// The outermost item on each line, as an item that starts on the line of another, as in `- - a`,
// lies within it.
function itemColumnsIn(node: Nodes, columns = new Map<number, number>()): Map<number, number> {
  if ("children" in node) for (const child of node.children) itemColumnsIn(child, columns);
  // Set after the items within it, so that the outermost one stays.
  if (node.type === "listItem") {
    columns.set(
      linesOf(node).start,
      node.position?.start.column ?? /* istanbul ignore next -- treeOf() places each node */ 1,
    );
  }
  return columns;
}

function changedOn(hunks: Hunk[], side: "old" | "new"): Set<number> {
  return new Set(
    hunks.flatMap((hunk) =>
      hunk.lines
        .filter((line) => line.kind !== "unchanged" && isOn(line.kind, side))
        .map((line) => line[side]),
    ),
  );
}

function newLineOf(hunks: Hunk[], old: number): number {
  let shift = 0;
  for (const hunk of hunks) {
    if (old < hunk.old) break;
    const line = hunk.lines.find((each) => each.old === old && isOn(each.kind, "old"));
    if (line !== undefined) return line.new;
    shift = hunk.new + countOn(hunk, "new") - (hunk.old + countOn(hunk, "old"));
  }
  return old + shift;
}

function runTextOf(text: string, start: number, end: number): string {
  const lines = text.split("\n").slice(start - 1, end);
  const indent = Math.min(...lines.map((line) => line.search(/\S/)).filter((at) => at !== -1));
  return "\n".repeat(start - 1) + lines.map((line) => line.slice(indent)).join("\n");
}

type Run = { before: number | undefined; start: number; end: number };

function runsOf(hunks: Hunk[], sides: Sides, newLeaves: Leaf[]): Run[] {
  const removed = changedOn(hunks, "old");
  const runs: Run[] = [];
  let open: Run | undefined;
  for (const leaf of leavesShownIn(sides.old)) {
    const { start, end } = linesOf(leaf);
    if (!holdsAny(removed, start, end)) {
      open = undefined;
      continue;
    }
    const line = newLineOf(hunks, start);
    const next = newLeaves.find((each) => linesOf(each).end >= line);
    const before = next === undefined ? undefined : linesOf(next).start;
    if (open !== undefined && open.before === before) {
      open.end = end;
      continue;
    }
    open = { before, start, end };
    runs.push(open);
  }
  return runs;
}

function holdsAny(lines: Set<number>, start: number, end: number): boolean {
  for (let line = start; line <= end; line++) if (lines.has(line)) return true;
  return false;
}

export function renderedDiffOf(diff: string, sides: Sides): RenderedDiff {
  const hunks = hunksOf(diff);
  const added = changedOn(hunks, "new");
  const runs = runsOf(hunks, sides, leavesShownIn(sides.new));
  const itemColumns = itemColumnsIn(treeOf(sides.new));
  const removedBefore = (line: number | undefined) =>
    runs
      .filter((run) => run.before === line)
      .map((run) => runTextOf(sides.old, run.start, run.end));
  const oldElementsOf = (texts: string[]): DiffElement[] =>
    texts.flatMap((text) =>
      elementsOf(text).map((element) => ({ side: "old" as const, ...element })),
    );
  // A leaf's first element starts on the leaf's first line, before which its removed runs show.
  const elements = elementsOf(sides.new).flatMap((element): DiffElement[] => [
    ...oldElementsOf(removedBefore(element.lines.start)),
    { side: "new", ...element },
  ]);
  return {
    removedAt: (line) => (line !== undefined && itemColumns.has(line) ? [] : removedBefore(line)),
    removedBeforeItem: ({ line, column }) =>
      itemColumns.get(line) === column ? removedBefore(line) : [],
    isAdded: ({ start, end }) => holdsAny(added, start, end),
    elements: [...elements, ...oldElementsOf(removedBefore(undefined))],
  };
}

/**
 * Gives the element counted from 1 down `elements`. On the new side, lines that no element holds
 * lie beside the last element before them, as a blank line between two lies in none. 0 is the
 * file's header, for lines that no element of their side holds, as once a fix has put a removed
 * line back.
 */
export function elementOnDiff(elements: DiffElement[], lines: LineRange | undefined): number {
  if (lines === undefined) return 0;
  const line = lines.end;
  const onSide = elements
    .map((element, index) => ({ element, number: index + 1 }))
    .filter(({ element }) => element.side === (lines.side === "old" ? "old" : "new"));
  const found =
    lines.side === "old"
      ? onSide.find(({ element }) => element.lines.start <= line && line <= element.lines.end)
      : (onSide.findLast(({ element }) => element.lines.start <= line) ?? onSide[0]);
  return found?.number ?? 0;
}

export function markedOnDiff(
  elements: DiffElement[],
  lines: LineRange | undefined,
): LineRange | undefined {
  if (lines === undefined || lines.cell !== undefined) return lines;
  const element = elements[elementOnDiff(elements, lines) - 1];
  return element === undefined ? lines : markedOf(lines, element.at);
}
