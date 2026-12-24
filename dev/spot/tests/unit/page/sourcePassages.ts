// The passages that the page asks for of a file's source, and the answers that come to them, as
// every view by source lines sends and takes them.
import { bodiesAsked, commandIdAt } from "./browser";
import { after } from "./mount";
import { settle as settleResult } from "../../../src/state/commands";

type Run = { id: number; text: string };

/** The first passage of a file whose names the browser doesn't keep, on a page in English. */
export function firstPassage(path: string, runs: readonly Run[], whole = runs) {
  return {
    command: "passage",
    params: {
      language: "en",
      model: "sonnet",
      form: "source",
      blocks: runs,
      context: { whole: [{ id: 0, text: path }, ...whole] },
    },
  };
}

export function passagesAsked(): unknown[] {
  return bodiesAsked().filter((body) => JSON.stringify(body).startsWith('{"command":"passage"'));
}

/** Each piece is its line's number in the file, from 1, its prose, and its translation. */
export function answerPieces(
  at: number,
  ...pieces: [lineNumber: number, prose: string, translation: string][]
): Promise<void> {
  settleResult(commandIdAt(at), {
    names: [],
    translations: pieces.map(([lineNumber, prose, translation]) => ({
      lineNumber,
      prose,
      translation,
    })),
  });
  return after(() => {});
}
