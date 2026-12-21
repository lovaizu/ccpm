// How a diff shows in the page's language: its changes as the files as written give them, each of
// its lines drawn from its side's translation at the same line number, so that a removed line and
// an added line each name their own line in their own side's file, as on the diff as written.
import type { Diff } from "../../state/pullRequest";

/** `sides` hold each side's file line for line, `old` where the branch left its base. */
export function diffDrawnFrom(
  _diff: Diff,
  _sides: { old: readonly string[]; new: readonly string[] },
): Diff {
  // TODO(rn@ccpm): task 005 draws each line of the diff, and each side's file, from its side.
  throw new Error("spot: not built: translatedDiff.diffDrawnFrom");
}
