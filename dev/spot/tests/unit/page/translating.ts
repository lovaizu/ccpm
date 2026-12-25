// What the page asks for to translate a file, and the answers that come to it, as every view sends
// and takes them.
import { bodiesAsked, commandIdsOf, replyTimes } from "./browser";
import * as v from "valibot";
import { after } from "./mount";
import { settle as settleResult, takePart } from "../../../src/state/commands";

type Block = { id: number; text: string };

/** Of a passage as it went, what tells which blocks of its file go to which model, and how named. */
export const PassageSent = v.object({
  command: v.literal("passage"),
  params: v.object({
    model: v.string(),
    blocks: v.array(v.object({ id: v.number(), text: v.string() })),
    names: v.optional(v.unknown()),
    isAskedAgain: v.optional(v.boolean()),
  }),
});

type Piece = [lineNumber: number, prose: string, translation: string];

/** For a file whose names the browser doesn't keep, which go beside its passages. */
export function replyToTranslation(passages: number): void {
  replyTimes("POST /api/commands, tree", passages + 1);
}

/** Of a file's source, on a page in English, while the browser keeps none of its names. */
export function firstPassage(path: string, runs: readonly Block[]) {
  return {
    command: "passage",
    params: {
      language: "en",
      model: "sonnet",
      form: "source",
      blocks: runs,
      whole: [{ id: 0, text: path }, ...runs],
    },
  };
}

export function passagesAsked(): unknown[] {
  return bodiesAsked().filter((body) => JSON.stringify(body).startsWith('{"command":"passage"'));
}

function passageIdAt(index: number): string {
  const id = commandIdsOf("passage").at(index);
  if (id === undefined) throw new Error(`the page sent no passage at ${index}`);
  return id;
}

/** `index` counts the passages that the page sent in the case, or back from the last where below 0. */
export function partComes(index: number, ...items: unknown[]): Promise<void> {
  return after(() => takePart(passageIdAt(index), items));
}

/** The names come after the passage, where the file waits for them. */
export async function answerPassage(
  index: number,
  items: readonly unknown[],
  names: readonly unknown[] = [],
): Promise<void> {
  await partComes(index, ...items);
  settleResult(passageIdAt(index), {});
  for (const id of commandIdsOf("names")) settleResult(id, { names });
  await after(() => {});
}

export const pieceOf = ([lineNumber, prose, translation]: Piece) => ({
  lineNumber,
  prose,
  translation,
});

/** Each piece is its line's number in the file, from 1, its prose, and its translation. */
export function answerPieces(index: number, ...pieces: Piece[]): Promise<void> {
  return answerPassage(index, pieces.map(pieceOf));
}
