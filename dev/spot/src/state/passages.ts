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

/**
 * Each passage holds whole blocks in their order, of at most `mostChars` characters together, or one
 * longer block alone.
 */
export function passagesOf(blocks: readonly Block[], mostChars: number): Block[][] {
  const passages: Block[][] = [];
  let chars = 0;
  for (const block of blocks) {
    const open = passages.at(-1);
    chars += block.text.length;
    if (open !== undefined && chars <= mostChars) {
      open.push(block);
    } else {
      passages.push([block]);
      chars = block.text.length;
    }
  }
  return passages;
}

const AROUND = { before: 4, after: 2 };

// TODO(rn@ccpm): 005 gives a source its title, the file's path as a block of the id 0, which lies
// before the first line.
function titleOf(file: FileProse): Block | undefined {
  return file.blocks.find((block) => block.headingLevel === 1);
}

function headingsOver(blocks: readonly Block[], at: number): Block[] {
  let level = blocks[at]?.headingLevel ?? Infinity;
  return blocks.slice(0, at).reduceRight<Block[]>((over, block) => {
    if (block.headingLevel === undefined || block.headingLevel >= level) return over;
    level = block.headingLevel;
    return [block, ...over];
  }, []);
}

/**
 * `names` is undefined while the file has none. Blocks already translated may lie between those of
 * the passage, so what's above and around it is taken for each of its blocks.
 */
export function askedOf(
  file: FileProse,
  passage: readonly Block[],
  { language, model, names }: Pick<PassageAsked, "language" | "model" | "names">,
): PassageAsked {
  const { form, blocks } = file;
  const asked = { language, model, form, blocks: [...passage], ...(names && { names }) };
  if (names === undefined || model === "haiku") {
    return { ...asked, context: { whole: [...blocks] } };
  }
  const own = new Set(passage.map(({ id }) => id));
  const places = blocks.flatMap(({ id }, at) => (own.has(id) ? [at] : []));
  const over = new Set([titleOf(file), ...places.flatMap((at) => headingsOver(blocks, at))]);
  const near = new Set(
    places.flatMap((at) => blocks.slice(Math.max(0, at - AROUND.before), at + AROUND.after + 1)),
  );
  const besidesOwn = (taken: ReadonlySet<Block | undefined>) =>
    blocks.filter((block) => taken.has(block) && !own.has(block.id));
  return { ...asked, context: { above: besidesOwn(over), around: besidesOwn(near) } };
}
