import type { Diff } from "../../../../../plugins/spot/contract/reads";
import { withTexts } from "../sheet/patch";

function endedAs(written: string, lines: readonly string[]): string {
  return `${lines.join("\n")}${written.endsWith("\n") ? "\n" : ""}`;
}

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
