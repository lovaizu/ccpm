import type { FitsLine } from "../../sheet/fileProse";
import { isStrictJson } from "./parse";

const STRING_WITH_ITS_COLON = /"(?:[^"\\]|\\.)*"(\s*:)?/g;

const withoutValueTexts = (line: string) =>
  line.replace(STRING_WITH_ITS_COLON, (found, colon?: string) =>
    colon === undefined && isStrictJson(found) ? '""' : found,
  );

const fitsJsonLine: FitsLine = (written, shown) =>
  withoutValueTexts(written) === withoutValueTexts(shown);

export function lineRuleOf(lines: readonly string[]): FitsLine | undefined {
  return isStrictJson(lines.join("\n")) ? fitsJsonLine : undefined;
}
