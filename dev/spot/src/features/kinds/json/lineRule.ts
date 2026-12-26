// What a translation may change on a line of a JSON file: the text of its string values alone, so
// that the file still parses, and a comment on a translated part names the path that the part has in
// the file as written.
import type { FitsLine } from "../../../state/proseInPlace";
import { isStrictJson } from "./parse";

// A string of JSON never runs over lines, so each line holds its strings whole.
const STRING_WITH_ITS_COLON = /"(?:[^"\\]|\\.)*"(\s*:)?/g;

const withoutValueTexts = (line: string) =>
  line.replace(STRING_WITH_ITS_COLON, (found, colon?: string) =>
    colon === undefined && isStrictJson(found) ? '""' : found,
  );

const fitsJsonLine: FitsLine = (written, shown) =>
  withoutValueTexts(written) === withoutValueTexts(shown);

/** Undefined for a file that isn't strict JSON, whose parts have no path to keep. */
export function lineRuleOf(lines: readonly string[]): FitsLine | undefined {
  return isStrictJson(lines.join("\n")) ? fitsJsonLine : undefined;
}
