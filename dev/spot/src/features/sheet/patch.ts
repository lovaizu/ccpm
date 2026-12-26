// How the page reads the unified diff of a file as git writes it.
import type { Diff } from "../../../../../plugins/spot/contract/reads";

/** `old` and `new` count lines from 1 on each side. */
type PatchLine = {
  kind: "removed" | "added" | "unchanged";
  old: number;
  new: number;
  text: string;
};

/** `old` and `new` count lines from 1 on each side. */
export type Hunk = { old: number; new: number; lines: PatchLine[] };

// git leaves out a count of 1.
const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

// git's note of a missing newline at the end starts with a backslash, and is no line of either side.
const KINDS: Readonly<Record<string, PatchLine["kind"]>> = {
  "-": "removed",
  "+": "added",
  " ": "unchanged",
};

export function isOn(kind: PatchLine["kind"], side: "old" | "new"): boolean {
  return kind !== (side === "old" ? "added" : "removed");
}

export function countOn(hunk: Hunk, side: "old" | "new"): number {
  return hunk.lines.filter((line) => isOn(line.kind, side)).length;
}

// A side of no line names the line it follows.
function firstOf(start: string | undefined, count: string | undefined): number {
  return Number(start) + (count === "0" ? 1 : 0);
}

/** `lineAt` holds each line of the hunks by its index among the diff's own lines. */
function patchIn(diff: string): { hunks: Hunk[]; lineAt: Map<number, PatchLine> } {
  const hunks: Hunk[] = [];
  const lineAt = new Map<number, PatchLine>();
  let hunk: Hunk | undefined;
  let [old, next] = [0, 0];
  for (const [at, written] of diff.split("\n").entries()) {
    const header = HUNK.exec(written);
    if (header !== null) {
      hunk = { old: firstOf(header[1], header[2]), new: firstOf(header[3], header[4]), lines: [] };
      hunks.push(hunk);
      [old, next] = [hunk.old, hunk.new];
      continue;
    }
    // The lines before the first hunk are the header, whose names of the file start with - and +.
    const kind = KINDS[written.slice(0, 1)];
    if (hunk === undefined || kind === undefined) continue;
    const line = { kind, old, new: next, text: written.slice(1) };
    hunk.lines.push(line);
    lineAt.set(at, line);
    if (isOn(kind, "old")) old++;
    if (isOn(kind, "new")) next++;
  }
  return { hunks, lineAt };
}

export function hunksOf(diff: string): Hunk[] {
  return patchIn(diff).hunks;
}

export function markedFrom1Of(diff: string): { old: Set<number>; new: Set<number> } {
  const lines = hunksOf(diff).flatMap((hunk) => hunk.lines);
  return {
    old: new Set(lines.filter(({ kind }) => kind === "removed").map((line) => line.old)),
    new: new Set(lines.filter(({ kind }) => kind === "added").map((line) => line.new)),
  };
}

// The end of a file's last line starts no line of its own.
export function linesIn(text: string): string[] {
  return text.replace(/\n$/, "").split("\n");
}

export function withTexts(diff: string, textOf: (line: PatchLine) => string): string {
  const { lineAt } = patchIn(diff);
  return diff
    .split("\n")
    .map((written, at) => {
      const line = lineAt.get(at);
      return line === undefined ? written : `${written.slice(0, 1)}${textOf(line)}`;
    })
    .join("\n");
}

export function wholeSidesOf(diff: string): { old: string; new: string } | undefined {
  const lines = diff.split("\n");
  const first = lines.findIndex((line) => line.startsWith("@@ "));
  const [hunk] = hunksOf(diff);
  if (hunk === undefined) return undefined;
  const header = lines.slice(0, first);
  const textOf = (kind: PatchLine["kind"]) =>
    hunk.lines
      .filter((line) => line.kind === kind)
      .map((line) => `${line.text}\n`)
      .join("");
  if (header.includes("--- /dev/null")) return { old: "", new: textOf("added") };
  if (header.includes("+++ /dev/null")) return { old: textOf("removed"), new: "" };
  return undefined;
}

/** Only the patch's own lines where the diff gives no sides, each other line being a hole. */
export function newLinesOf({ diff, sides }: Diff): string[] {
  if (sides !== null) return linesIn(sides.new);
  const lines: string[] = [];
  for (const line of hunksOf(diff).flatMap((hunk) => hunk.lines)) {
    if (isOn(line.kind, "new")) lines[line.new - 1] = line.text;
  }
  return lines;
}

export function sidesOfDiff(diff: Diff): { old: string; new: string } | undefined {
  return diff.sides ?? wholeSidesOf(diff.diff);
}
