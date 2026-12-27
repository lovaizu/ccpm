// Which blocks of a file go to be translated from each way that a view shows it.
import type { Block, PassageAsked } from "../../../../../plugins/spot/contract/translation";
import type { ProseBlock } from "../../elements/translation";
import { writtenIn } from "../../i18n/written";
import { runsOf } from "./runs";

/**
 * `lines` are those that hard line breaks part the block's text into. The ids from the block's own
 * on are theirs, one for each.
 */
export type FileBlock = Block & { lines?: readonly string[] };

export type FitsLine = (written: string, shown: string) => boolean;

/**
 * `blocks` go in their order down the page. `words` are a rendered file's without its marks, where
 * most letters are prose, and left out for a source, whose code and keys would outnumber its prose.
 * `fits` is the kind's own rule of what may show for a line of a source.
 */
export type FileProse = {
  path: string;
  form: PassageAsked["form"];
  blocks: readonly FileBlock[];
  words?: readonly string[];
  fits?: FitsLine | undefined;
};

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

export function htmlProse(
  path: string,
  texts: readonly { text: string; headingLevel?: number }[],
): FileProse {
  return {
    path,
    form: "html",
    blocks: texts.map((each, id) => ({ id, ...each })),
    words: texts.map(({ text }) => wordsIn(text)),
  };
}

export function sourceProse(path: string, lines: readonly string[], fits?: FitsLine): FileProse {
  return {
    path,
    form: "source",
    blocks: runsOf(lines).flatMap(({ text, linesFrom1 }) =>
      writtenIn([text]) === undefined ? [] : [{ id: linesFrom1.start, text }],
    ),
    fits,
  };
}
