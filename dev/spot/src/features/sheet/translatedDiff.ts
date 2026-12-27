// How a diff shows in the page's language: its changes as the files as written give them, each of
// its lines drawn from its side's translation at the same line number, so that a removed line and
// an added line each name their own line in their own side's file, as on the diff as written.
import type { Diff } from "../../../../../plugins/spot/contract/reads";
import { withTexts } from "./patch";

function endedAs(written: string, lines: readonly string[]): string {
  return `${lines.join("\n")}${written.endsWith("\n") ? "\n" : ""}`;
}

/** `sides` hold each side's file line for line, `old` where the branch left its base. */
export function diffDrawnFrom(
  { diff, sides: written }: Diff,
  sides: { old: readonly string[]; new: readonly string[] },
): Diff {
  return {
    diff: withTexts(
      diff,
      (line) =>
        (line.kind === "removed" ? sides.old[line.old - 1] : sides.new[line.new - 1]) ??
        /* istanbul ignore next -- each side holds every line that the diff has on it */ line.text,
    ),
    sides: written && {
      old: endedAs(written.old, sides.old),
      new: endedAs(written.new, sides.new),
    },
  };
}
