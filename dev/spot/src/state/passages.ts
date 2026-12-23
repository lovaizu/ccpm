// Which blocks of a file go to the model together, and with how much of the file around them.
import type {
  Block,
  PassageAsked,
  TranslationModel,
} from "../../../../plugins/spot/server/passage";

/**
 * What a view shows of a file that goes to be translated, its `blocks` down the page. `words` are a
 * rendered file's without its marks, where most letters are prose, and left out for a source, whose
 * code and keys would outnumber its prose.
 */
export type FileProse = {
  path: string;
  form: PassageAsked["form"];
  blocks: readonly Block[];
  words?: readonly string[];
};

// As in the trials of 2026-12-23 whose translations read well: the first passage is short, so that
// the top of the file comes soonest, and Haiku thinks long over each passage, so its others are
// short too.
export const PASSAGE_CHARS: Readonly<Record<TranslationModel, { first: number; rest: number }>> = {
  sonnet: { first: 1200, rest: 9000 },
  haiku: { first: 1500, rest: 3000 },
};

// TODO(rn@ccpm): 003 fills passagesOf(), and askedOf() for the form "markdown". 005 fills askedOf()
// for "source", whose title is the file's path, a block of the id 0 before the first line.
/**
 * Each passage holds whole blocks in their order, of at most `mostChars` characters together, or one
 * longer block alone.
 */
export function passagesOf(_blocks: readonly Block[], _mostChars: number): Block[][] {
  throw new Error("passagesOf() isn't built yet");
}

/**
 * `names` is undefined while the file has none. Blocks already translated may lie between those of
 * the passage, so what's above and around it is taken for each of its blocks.
 */
export function askedOf(
  _file: FileProse,
  _passage: readonly Block[],
  _to: Pick<PassageAsked, "language" | "model" | "names">,
): PassageAsked {
  throw new Error("askedOf() isn't built yet");
}
