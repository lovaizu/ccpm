import { FILE_HEADER } from "../../sheet/kind";
import type { Heading, Nodes, Paragraph, PhrasingContent, Root } from "mdast";
import { type Leaf, leavesIn, linesFrom1Of, treeOf } from "../../../elements/markdownView/leaves";
import { type ProseBlock, proseBlocksOf } from "../../../elements/markdownView/proseBlocks";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";
import { elementsOf, leavesShownIn, markedOf } from "../../sheet/element";
import { countOn, type Hunk, hunksOf, isOn } from "../../sheet/patch";
import { markedWordsOf } from "./markedWords";

type Sides = { old: string; new: string };

type Side = "old" | "new";

type Lines = { start: number; end: number };

export type DiffElement = {
  side: Side;
  lines: LineRange;
  atFrom1: number;
};

type StartFrom1 = { line: number; column: number };

export type RenderedDiff = {
  removedAt: (lineFrom1: number | undefined) => string[];
  removedBeforeItem: (start: StartFrom1) => string[];
  isAdded: (linesFrom1: Lines) => boolean;
  isRewritten: (linesFrom1: Lines) => boolean;
  markWordsIn: (newTree: Root) => void;
  elements: DiffElement[];
};

function itemColumnsIn(node: Nodes, columns = new Map<number, number>()): Map<number, number> {
  if ("children" in node) for (const child of node.children) itemColumnsIn(child, columns);
  if (node.type === "listItem") {
    columns.set(
      linesFrom1Of(node).start,
      node.position?.start.column ?? /* istanbul ignore next -- treeOf() places each node */ 1,
    );
  }
  return columns;
}

function changedOn(hunks: Hunk[], side: Side): Set<number> {
  return new Set(
    hunks.flatMap((hunk) =>
      hunk.lines
        .filter((line) => line.kind !== "unchanged" && isOn(line.kind, side))
        .map((line) => line[side]),
    ),
  );
}

const otherOf = (side: Side): Side => (side === "old" ? "new" : "old");

function lineAcrossOf(hunks: Hunk[], from: Side, line: number): number {
  const to = otherOf(from);
  let shift = 0;
  for (const hunk of hunks) {
    if (line < hunk[from]) break;
    const found = hunk.lines.find((each) => each[from] === line && isOn(each.kind, from));
    if (found !== undefined) return found[to];
    shift = hunk[to] + countOn(hunk, to) - (hunk[from] + countOn(hunk, from));
  }
  return line + shift;
}

type RemovedRun = { before: number | undefined; start: number; end: number; leaves: Leaf[] };

function removedTextOf({ start, end }: RemovedRun, sides: Sides): string {
  const lines = sides.old.split("\n").slice(start - 1, end);
  const indent = Math.min(...lines.map((line) => line.search(/\S/)).filter((at) => at !== -1));
  return "\n".repeat(start - 1) + lines.map((line) => line.slice(indent)).join("\n");
}

function removedRunsOf(hunks: Hunk[], sides: Sides, newLeaves: Leaf[]): RemovedRun[] {
  const removed = changedOn(hunks, "old");
  const runs: RemovedRun[] = [];
  let open: RemovedRun | undefined;
  for (const leaf of leavesShownIn(sides.old)) {
    const { start, end } = linesFrom1Of(leaf);
    if (!holdsAny(removed, start, end)) {
      open = undefined;
      continue;
    }
    const line = lineAcrossOf(hunks, "old", start);
    const next = newLeaves.find((each) => linesFrom1Of(each).end >= line);
    const before = next === undefined ? undefined : linesFrom1Of(next).start;
    if (open !== undefined && open.before === before) {
      open.end = end;
      open.leaves.push(leaf);
      continue;
    }
    open = { before, start, end, leaves: [leaf] };
    runs.push(open);
  }
  return runs;
}

function holdsAny(lines: Set<number>, start: number, end: number): boolean {
  for (let line = start; line <= end; line++) if (lines.has(line)) return true;
  return false;
}

type Worded = Paragraph | Heading;

function isWorded(leaf: Leaf): leaf is Worded {
  return leaf.type === "paragraph" || leaf.type === "heading";
}

function kindOf(leaf: Worded, text: string): string {
  const { line, column } = leaf.position
    ?.start ?? /* istanbul ignore next -- treeOf() places each node */ { line: 1, column: 1 };
  const lead = text.split("\n")[line - 1]?.slice(0, column - 1);
  return leaf.type === "heading" ? `${lead}h${leaf.depth}` : `${lead}p`;
}

function keepsOnlyLinesOf(hunks: Hunk[], from: Side, lines: Lines, other: Lines): boolean {
  const changed = changedOn(hunks, from);
  for (let line = lines.start; line <= lines.end; line++) {
    if (changed.has(line)) continue;
    const across = lineAcrossOf(hunks, from, line);
    if (across < other.start || other.end < across) return false;
  }
  return true;
}

function rewritesOf(
  hunks: Hunk[],
  runs: RemovedRun[],
  newLeaves: Leaf[],
  sides: Sides,
): Map<number, PhrasingContent[]> {
  const added = changedOn(hunks, "new");
  const rewrites = new Map<number, PhrasingContent[]>();
  for (const { before, leaves } of runs) {
    const [old] = leaves;
    if (old === undefined || leaves.length !== 1) continue;
    const now = newLeaves.find((leaf) => linesFrom1Of(leaf).start === before);
    if (now === undefined || !isWorded(old) || !isWorded(now)) continue;
    const [oldLines, newLines] = [linesFrom1Of(old), linesFrom1Of(now)];
    if (kindOf(old, sides.old) !== kindOf(now, sides.new)) continue;
    if (!holdsAny(added, newLines.start, newLines.end)) continue;
    if (!keepsOnlyLinesOf(hunks, "old", oldLines, newLines)) continue;
    if (!keepsOnlyLinesOf(hunks, "new", newLines, oldLines)) continue;
    const words = markedWordsOf(
      { block: old, fileText: sides.old },
      { block: now, fileText: sides.new },
    );
    if (words !== undefined) rewrites.set(newLines.start, words);
  }
  return rewrites;
}

export function renderedDiffOf(diff: string, sides: Sides, marksWords: boolean): RenderedDiff {
  const hunks = hunksOf(diff);
  const added = changedOn(hunks, "new");
  const newLeaves = leavesShownIn(sides.new);
  const all = removedRunsOf(hunks, sides, newLeaves);
  const rewrites = marksWords
    ? rewritesOf(hunks, all, newLeaves, sides)
    : new Map<number, PhrasingContent[]>();
  const runs = all.filter((run) => run.before === undefined || !rewrites.has(run.before));
  const itemColumns = itemColumnsIn(treeOf(sides.new));
  const removedBefore = (line: number | undefined) =>
    runs.filter((run) => run.before === line).map((run) => removedTextOf(run, sides));
  const oldElementsOf = (texts: string[]): DiffElement[] =>
    texts.flatMap((text) =>
      elementsOf(text).map((element) => ({ side: "old" as const, ...element })),
    );
  const elements = elementsOf(sides.new).flatMap((element): DiffElement[] => [
    ...oldElementsOf(removedBefore(element.lines.start)),
    { side: "new", ...element },
  ]);
  return {
    removedAt: (line) => (line !== undefined && itemColumns.has(line) ? [] : removedBefore(line)),
    removedBeforeItem: ({ line, column }) =>
      itemColumns.get(line) === column ? removedBefore(line) : [],
    isAdded: ({ start, end }) => holdsAny(added, start, end),
    isRewritten: ({ start }) => rewrites.has(start),
    markWordsIn: (newTree) => {
      for (const leaf of leavesIn(newTree)) {
        const words = rewrites.get(linesFrom1Of(leaf).start);
        if (words !== undefined && isWorded(leaf)) leaf.children = structuredClone(words);
      }
    },
    elements: [...elements, ...oldElementsOf(removedBefore(undefined))],
  };
}

const AFTER_LAST_LINE = Number.MAX_VALUE;

export function proseOnDiff(diff: string, sides: Sides): ProseBlock[] {
  const removed = removedRunsOf(hunksOf(diff), sides, leavesShownIn(sides.new)).flatMap((run) =>
    proseBlocksOf(removedTextOf(run, sides)).map((block) => ({
      block,
      beforeLineFrom1: run.before ?? AFTER_LAST_LINE,
    })),
  );
  const now = proseBlocksOf(sides.new).map((block) => ({
    block,
    beforeLineFrom1: block.lineFrom1,
  }));
  return [...removed, ...now]
    .toSorted((one, other) => one.beforeLineFrom1 - other.beforeLineFrom1)
    .map(({ block }) => block);
}

export function elementFrom1OnDiff(elements: DiffElement[], lines: LineRange | undefined): number {
  if (lines === undefined) return FILE_HEADER;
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
  const element = elements[elementFrom1OnDiff(elements, lines) - 1];
  return element === undefined ? lines : markedOf(lines, element.atFrom1);
}
