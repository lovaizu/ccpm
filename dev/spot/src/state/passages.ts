// Which blocks of a file go to the model together, and with how much of the file around them.
import {
  type Block,
  type PassageAsked,
  SOURCE_TITLE_ID,
  type TranslationModel,
} from "../../../../plugins/spot/server/passage";

/** What stands for a hard line break in a block's text and in its translation. */
export const LINE_BREAK = "<br>";

/**
 * `lines` are those that hard line breaks part the block's text into, left out where none does. The
 * ids from the block's own on are theirs, one for each.
 */
type FileBlock = Block & { lines?: readonly string[] };

/**
 * What a view shows of a file that goes to be translated, its `blocks` down the page. `words` are a
 * rendered file's without its marks, where most letters are prose, and left out for a source, whose
 * code and keys would outnumber its prose.
 */
export type FileProse = {
  path: string;
  form: PassageAsked["form"];
  blocks: readonly FileBlock[];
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
export function passagesOf(blocks: readonly FileBlock[], mostChars: number): FileBlock[][] {
  const passages: FileBlock[][] = [];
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

const linesOf = ({ text, lines }: FileBlock): readonly string[] => lines ?? [text];

// Each line goes as a block of its own, so that no break rests on the model's copying it.
function sentOf(blocks: readonly FileBlock[]): Block[] {
  return blocks.flatMap((block) =>
    linesOf(block).flatMap((text, at) =>
      text === ""
        ? []
        : [
            {
              id: block.id + at,
              text,
              ...(block.headingLevel !== undefined && { headingLevel: block.headingLevel }),
            },
          ],
    ),
  );
}

/** `came` holds what askedOf()'s blocks came back as, by id. Undefined where it lacks a line. */
export function translationIn(
  came: ReadonlyMap<number, string>,
  block: FileBlock,
): string | undefined {
  const lines = linesOf(block).map((text, at) => (text === "" ? text : came.get(block.id + at)));
  return lines.includes(undefined) ? undefined : lines.join(LINE_BREAK);
}

const AROUND = { before: 4, after: 2 };

function titleOf(file: FileProse): FileBlock | undefined {
  return file.blocks.find((block) => block.headingLevel === 1);
}

// A source has no heading that names it, but its path does.
function pathAsTitle({ form, path }: FileProse): Block[] {
  return form === "source" ? [{ id: SOURCE_TITLE_ID, text: path }] : [];
}

function headingsOver(blocks: readonly FileBlock[], at: number): FileBlock[] {
  let level = blocks[at]?.headingLevel ?? Infinity;
  return blocks.slice(0, at).reduceRight<FileBlock[]>((over, block) => {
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
  passage: readonly FileBlock[],
  { language, model, names }: Pick<PassageAsked, "language" | "model" | "names">,
): PassageAsked {
  const { form, blocks } = file;
  const asked = { language, model, form, blocks: sentOf(passage), ...(names && { names }) };
  const title = pathAsTitle(file);
  if (names === undefined || model === "haiku") {
    return { ...asked, context: { whole: [...title, ...sentOf(blocks)] } };
  }
  const own = new Set(passage.map(({ id }) => id));
  const places = blocks.flatMap(({ id }, at) => (own.has(id) ? [at] : []));
  const over = new Set([titleOf(file), ...places.flatMap((at) => headingsOver(blocks, at))]);
  const near = new Set(
    places.flatMap((at) => blocks.slice(Math.max(0, at - AROUND.before), at + AROUND.after + 1)),
  );
  const besidesOwn = (taken: ReadonlySet<FileBlock | undefined>) =>
    sentOf(blocks.filter((block) => taken.has(block) && !own.has(block.id)));
  return {
    ...asked,
    context: { above: [...title, ...besidesOwn(over)], around: besidesOwn(near) },
  };
}
