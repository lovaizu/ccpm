import type { Block, PassageAsked } from "../../../../../plugins/spot/contract/translation";
import type { ProseBlock } from "../../elements/markdownView/proseBlocks";
import { writtenIn } from "../../i18n/written";
import { runsOf } from "./runs";

export type FileBlock = Block & { lines?: readonly string[] };

export type FitsLine = (written: string, shown: string) => boolean;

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

function textWithoutTags(html: string): string {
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
    words: texts.map(({ text }) => textWithoutTags(text)),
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
