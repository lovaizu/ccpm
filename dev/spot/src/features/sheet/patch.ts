// How the page reads the unified diff of a file as git writes it.
import type { Diff } from "../../state/pullRequest";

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

export function hunksOf(diff: string): Hunk[] {
  const hunks: Hunk[] = [];
  let hunk: Hunk | undefined;
  let [old, next] = [0, 0];
  for (const line of diff.split("\n")) {
    const header = HUNK.exec(line);
    if (header !== null) {
      hunk = { old: firstOf(header[1], header[2]), new: firstOf(header[3], header[4]), lines: [] };
      hunks.push(hunk);
      [old, next] = [hunk.old, hunk.new];
      continue;
    }
    // The lines before the first hunk are the header, whose names of the file start with - and +.
    const kind = KINDS[line.slice(0, 1)];
    if (hunk === undefined || kind === undefined) continue;
    hunk.lines.push({ kind, old, new: next, text: line.slice(1) });
    if (isOn(kind, "old")) old++;
    if (isOn(kind, "new")) next++;
  }
  return hunks;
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

export function sidesOfDiff(diff: Diff): { old: string; new: string } | undefined {
  return diff.sides ?? wholeSidesOf(diff.diff);
}
