// Which blocks of a file go to be translated from each way that a view shows it.
import type { ProseBlock } from "../../elements/translation";
import type { FileProse } from "../../state/passages";

export function markdownProse(path: string, prose: readonly ProseBlock[]): FileProse {
  let lineAt = 0;
  return {
    path,
    form: "markdown",
    blocks: prose.map(({ text, lines, headingLevel }) => {
      const id = lineAt;
      lineAt += lines?.length ?? 1;
      return {
        id,
        text,
        ...(lines !== undefined && { lines }),
        ...(headingLevel !== undefined && { headingLevel }),
      };
    }),
    words: prose.map(({ words }) => words),
  };
}

// TODO(rn@ccpm): 004 fills htmlProse(), and FileHtml.tsx hands the frame what translationOfFile()
// gives of it.
/** `texts` are HTML, as the picker hands them so far, in the order that the frame draws them. */
export function htmlProse(_path: string, _texts: readonly string[]): FileProse {
  throw new Error("htmlProse() isn't built yet");
}

// TODO(rn@ccpm): 005 fills sourceProse() by runs.ts, and translatedSource.ts reads each run from
// what translationOfFile() gives of it, for each side's file of a unified diff too.
export function sourceProse(_path: string, _lines: readonly string[]): FileProse {
  throw new Error("sourceProse() isn't built yet");
}
