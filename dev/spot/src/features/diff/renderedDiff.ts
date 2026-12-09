// Which blocks the diff of a Markdown file shows rendered, in their order down the page: each leaf
// block of the file in the working tree, added where the diff adds any of its lines; before it, or
// before the item of a list that it starts, the blocks of the file where the branch left the base
// branch that the diff removes in its place, each run of them as a text of its own; and which of
// those elements a comment or a thread on lines of a side lies beside.
import type { Nodes } from "mdast";
import { type Leaf, treeOf } from "../../elements/leaves";
import type { LineRange } from "../../state/feedback";
import type { Diff } from "../../state/pullRequest";
import { elementsOf, leavesShownIn, markedOf } from "../file/element";
import { type Hunk, hunksOf, wholeSidesOf } from "./patch";

/** The whole text of a file on each side of the diff. */
type Sides = { old: string; new: string };

/**
 * An element of the rendered diff: `side`, the side of the diff it's on, `old` for a removed block
 * and `new` for any other; `lines`, the lines of that side that it holds; and `at`, the line it's
 * known by, which its frame carries as `data-line`, as elementsOf() of element.ts gives them.
 */
export type DiffElement = {
  side: "old" | "new";
  lines: { start: number; end: number };
  at: number;
};

/** Where a node of Markdown starts: its line and its column, each counted from 1. */
type Start = { line: number; column: number };

/**
 * The rendered diff: `removedAt(line)`, the texts of the runs of removed blocks that show before
 * the new side's block whose first line is `line`, where no item of a list starts on that line, or
 * after the last block where `line` is undefined, in order, or [] where none does; each text holds
 * its blocks' lines of the old side with each line before them blank, so that each block keeps its
 * line's number, and with the indent that its lines share taken off, so that an item of a list
 * nested deep reads as an item. `removedBeforeItem(start)`, the texts of the runs that show before
 * the new side's item of a list that starts at `start`, as removedAt() gives them, where it's the
 * outermost of the items that start on that line, so that a removed item shows among the items of
 * its list, not inside the next one; or [] for any other item. `isAdded(lines)`, whether the diff
 * adds any of `lines` of the new side; and `elements`, each element of the page in its order down
 * the page.
 */
export type RenderedDiff = {
  removedAt: (line: number | undefined) => string[];
  removedBeforeItem: (start: Start) => string[];
  isAdded: (lines: { start: number; end: number }) => boolean;
  elements: DiffElement[];
};

/**
 * Gives the whole text of each side of `diff`'s file: the sides it gives, or, where it gives none,
 * the sides that it holds whole, as for a file added or removed; or undefined where it holds
 * neither, as for "" or a diff of files too large to give the sides of.
 */
export function sidesOfDiff(diff: Diff): Sides | undefined {
  return diff.sides ?? wholeSidesOf(diff.diff);
}

// The lines of `node`, counted from 1.
function linesOf(node: Nodes): { start: number; end: number } {
  return {
    start: node.position?.start.line ?? /* istanbul ignore next -- treeOf() places each node */ 1,
    end: node.position?.end.line ?? /* istanbul ignore next -- treeOf() places each node */ 1,
  };
}

// The column that the outermost item of a list within `node` that starts on each line starts at,
// by that line, as an item that starts on the line of another, as in `- - a`, lies within it.
function itemsIn(node: Nodes, columns = new Map<number, number>()): Map<number, number> {
  if ("children" in node) for (const child of node.children) itemsIn(child, columns);
  // Set after the items within it, so that the outermost one stays.
  if (node.type === "listItem") {
    columns.set(
      linesOf(node).start,
      node.position?.start.column ?? /* istanbul ignore next -- treeOf() places each node */ 1,
    );
  }
  return columns;
}

// The line of the new side that the line `old` of the old side lies at, by `hunks`: the line itself
// where it's unchanged, the line that comes next there where it's removed, and, outside the hunks,
// the line moved by the lines that the hunks before it added and removed.
function newLineOf(hunks: Hunk[], old: number): number {
  let shift = 0;
  for (const hunk of hunks) {
    if (old < hunk.old) break;
    const line = hunk.lines.find((each) => each.old === old && each.kind !== "added");
    if (line !== undefined) return line.new;
    const onNew = hunk.lines.filter((each) => each.kind !== "removed").length;
    const onOld = hunk.lines.filter((each) => each.kind !== "added").length;
    shift = hunk.new + onNew - (hunk.old + onOld);
  }
  return old + shift;
}

// The text of the lines from `start` to `end` of `text`, each line before them blank, and the indent
// that they share taken off.
function runTextOf(text: string, start: number, end: number): string {
  const lines = text.split("\n").slice(start - 1, end);
  // Each line that holds text starts its text after its indent.
  const indent = Math.min(...lines.map((line) => line.search(/\S/)).filter((at) => at !== -1));
  return "\n".repeat(start - 1) + lines.map((line) => line.slice(indent)).join("\n");
}

// The runs of the old side's removed leaves, by the first line of the new side's leaf that each
// shows before, or undefined for after the last: each run of removed leaves in a row that show
// before the same leaf, as its first and its last line.
function runsOf(
  hunks: Hunk[],
  sides: Sides,
  newLeaves: Leaf[],
): { before: number | undefined; start: number; end: number }[] {
  const removed = new Set(
    hunks.flatMap((hunk) =>
      hunk.lines.filter((line) => line.kind === "removed").map((line) => line.old),
    ),
  );
  const runs: { before: number | undefined; start: number; end: number }[] = [];
  // The run that the next removed leaf joins where it shows before the same leaf.
  let open: (typeof runs)[number] | undefined;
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

// Whether `lines` holds any line from `start` to `end`.
function holdsAny(lines: Set<number>, start: number, end: number): boolean {
  for (let line = start; line <= end; line++) if (lines.has(line)) return true;
  return false;
}

/**
 * Gives the rendered diff of a Markdown file whose unified diff, as git writes it, is `diff`, and
 * whose whole text on each side is `sides`, as RenderedDiff says. A removed block is a leaf block of
 * the old side, as leaves.ts tells them, that holds a removed line; it shows before the first block
 * of the new side that ends at or after the line that its first line lies at there, as the diff
 * lines the sides up, or before the outermost item of a list that starts on that block's first
 * line, or after the last block where none does. Removed blocks in a row that show
 * before the same block make one run, and a block that the diff keeps, or one that shows before
 * another block, starts a new run.
 */
export function renderedDiffOf(diff: string, sides: Sides): RenderedDiff {
  const hunks = hunksOf(diff);
  const added = new Set(
    hunks.flatMap((hunk) =>
      hunk.lines.filter((line) => line.kind === "added").map((line) => line.new),
    ),
  );
  const runs = runsOf(hunks, sides, leavesShownIn(sides.new));
  const items = itemsIn(treeOf(sides.new));
  // The texts of the runs that show before the new side's block whose first line is `line`.
  const before = (line: number | undefined) =>
    runs
      .filter((run) => run.before === line)
      .map((run) => runTextOf(sides.old, run.start, run.end));
  const oldIn = (texts: string[]): DiffElement[] =>
    texts.flatMap((text) =>
      elementsOf(text).map((element) => ({ side: "old" as const, ...element })),
    );
  // A leaf's first element starts on the leaf's first line, before which its removed runs show.
  const elements = elementsOf(sides.new).flatMap((element): DiffElement[] => [
    ...oldIn(before(element.lines.start)),
    { side: "new", ...element },
  ]);
  return {
    removedAt: (line) => (line !== undefined && items.has(line) ? [] : before(line)),
    removedBeforeItem: ({ line, column }) => (items.get(line) === column ? before(line) : []),
    isAdded: ({ start, end }) => holdsAny(added, start, end),
    elements: [...elements, ...oldIn(before(undefined))],
  };
}

/**
 * Gives the element, counted from 1 down `elements`, as renderedDiffOf() gives them, that what's
 * on `lines` lies beside: on the old side, the element that holds their last line; on the new
 * side, the element that holds it, or the last element before it, as a blank line between two lies
 * in none, or the first element for a line above every element; or 0, the file's header, where
 * `lines` is undefined, as for the whole file, or where no element of their side does, as once a
 * fix has put a removed line back.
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

/**
 * Gives the lines that the rendered diff marks while a thread on `lines` is open, among
 * `elements`, as renderedDiffOf() gives them: the cell's own where `lines` is on a cell; else from
 * the first of `lines`, or from the line its element is known by where that lies above them, to that
 * line, as markedOf() of element.ts gives them, on their side; the lines themselves where no element
 * holds them; or undefined where `lines` is undefined, as for a thread on the whole file.
 */
export function markedOnDiff(
  elements: DiffElement[],
  lines: LineRange | undefined,
): LineRange | undefined {
  if (lines === undefined || lines.cell !== undefined) return lines;
  const element = elements[elementOnDiff(elements, lines) - 1];
  return element === undefined ? lines : markedOf(lines, element.at);
}
