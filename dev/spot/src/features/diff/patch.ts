// How the page reads the unified diff of a file as git writes it: its hunks, each line of them with
// its kind and its number on each side, which side each kind of line is on, and the text of each
// side where the diff holds it whole.

/**
 * A line of a hunk: `kind`, whether the diff removes it, adds it, or leaves it unchanged; `old` and
 * `new`, its number on each side, or, on the side it isn't on, the number of the line that comes
 * next there; and `text`, the line without the character that marks its kind.
 */
type PatchLine = {
  kind: "removed" | "added" | "unchanged";
  old: number;
  new: number;
  text: string;
};

/**
 * A hunk: `old` and `new`, the number of its first line on each side, or, where it holds no line
 * of a side, the number of the line after the one it follows there; and its `lines`, in order.
 */
export type Hunk = { old: number; new: number; lines: PatchLine[] };

// The header of a hunk, which gives the first line of each side and its count, as git writes it,
// which leaves out a count of 1.
const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

// The kind of a line of a hunk, by the character it starts with; git's note of a missing newline at
// the end starts with a backslash, and is no line of either side.
const KINDS: Readonly<Record<string, PatchLine["kind"]>> = {
  "-": "removed",
  "+": "added",
  " ": "unchanged",
};

/**
 * Gives whether a line of the kind `kind` is on `side` of the diff: a removed line on the old side
 * alone, an added line on the new alone, and an unchanged line on both.
 */
export function isOn(kind: PatchLine["kind"], side: "old" | "new"): boolean {
  return kind !== (side === "old" ? "added" : "removed");
}

/** Gives the count of the lines of `hunk` that are on `side`, as isOn() tells them. */
export function countOn(hunk: Hunk, side: "old" | "new"): number {
  return hunk.lines.filter((line) => isOn(line.kind, side)).length;
}

// The number of a side's first line in a hunk, from the start and the count that its header gives,
// where a side of no line names the line it follows.
function firstOf(start: string | undefined, count: string | undefined): number {
  return Number(start) + (count === "0" ? 1 : 0);
}

/**
 * Gives the hunks of `diff`, a file's unified diff as git writes it, in their order, the lines of
 * its header aside; or [] for a diff of no hunk, as "" or a change of the file's mode alone.
 */
export function hunksOf(diff: string): Hunk[] {
  const hunks: Hunk[] = [];
  let hunk: Hunk | undefined;
  // The number of the next line of each side.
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

/**
 * Gives the whole text of each side of the file whose unified diff is `diff`, each line ending in a
 * newline, where the diff holds the file's one side whole, as for a file added or removed: "" for
 * the side where the file isn't, which the diff's header names /dev/null; or undefined for any
 * other diff.
 */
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
