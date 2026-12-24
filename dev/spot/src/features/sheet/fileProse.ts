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

// Without its tags, whose names and attributes would count as English. The document that the parser
// makes loads and runs nothing.
function wordsIn(html: string): string {
  return new DOMParser().parseFromString(html, "text/html").body.textContent;
}

/** Each `text` is HTML, which a block of Markdown may hold. */
export function htmlProse(
  path: string,
  texts: readonly { text: string; headingLevel?: number }[],
): FileProse {
  return {
    path,
    form: "markdown",
    blocks: texts.map((each, id) => ({ id, ...each })),
    words: texts.map(({ text }) => wordsIn(text)),
  };
}

// TODO(rn@ccpm): 005 fills sourceProse() by runs.ts, and translatedSource.ts reads each run from
// what translationOfFile() gives of it, for each side's file of a unified diff too.
export function sourceProse(_path: string, _lines: readonly string[]): FileProse {
  throw new Error("sourceProse() isn't built yet");
}
