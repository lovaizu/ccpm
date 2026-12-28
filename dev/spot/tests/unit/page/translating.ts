import { bodiesAsked, commandIdsOf, replyTimes } from "./browser";
import * as v from "valibot";
import { after } from "./mount";
import { settleResult, takePart } from "./rig";

type Block = { id: number; text: string };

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

export function replyToTranslation(passageCount: number): void {
  replyTimes("POST /api/commands, tree", passageCount + 1);
}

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

export function partComes(index: number, ...items: unknown[]): Promise<void> {
  return after(() => takePart(passageIdAt(index), items));
}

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

export function answerPieces(index: number, ...pieces: Piece[]): Promise<void> {
  return answerPassage(index, pieces.map(pieceOf));
}
