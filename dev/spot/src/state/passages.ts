// Which blocks of a file go to the model together, and in what form with the whole file. A change of
// either raises WAY_OF_PASSAGES of the mod's translate.ts, and one of the whole file's form
// WAY_OF_NAMES too.
import {
  type Block,
  type NamesAsked,
  type PassageAsked,
  SOURCE_TITLE_ID,
} from "../../../../plugins/spot/server/passage";
import {
  MODEL_TRAITS,
  type TranslationModel,
} from "../../../../plugins/spot/server/translationModel";
import type { FitsLine } from "./proseInPlace";

export const HARD_LINE_BREAK = "<br>";

/**
 * `lines` are those that hard line breaks part the block's text into. The ids from the block's own
 * on are theirs, one for each.
 */
export type FileBlock = Block & { lines?: readonly string[] };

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

// As in the trials of 2026-12-24.
const PASSAGE_CHARS = { short: 900, long: 5000 } as const;

// Short, so that the top of the file comes soonest.
export const FIRST_PASSAGE_CHARS = PASSAGE_CHARS.short;

export function laterPassageCharsOf(model: TranslationModel): number {
  return PASSAGE_CHARS[MODEL_TRAITS[model].passagesAfterFirst];
}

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
export function sentOf(blocks: readonly FileBlock[]): Block[] {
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

export function translationIn(
  cameById: ReadonlyMap<number, string>,
  block: FileBlock,
): { shown: string; isWhole: boolean } | undefined {
  const asked = linesOf(block).map((text, at) => ({
    text,
    translation: text === "" ? text : cameById.get(block.id + at),
  }));
  if (asked.every(({ text, translation }) => text === "" || translation === undefined)) {
    return undefined;
  }
  return {
    shown: asked.map(({ text, translation }) => translation ?? text).join(HARD_LINE_BREAK),
    isWhole: asked.every(({ translation }) => translation !== undefined),
  };
}

// A source has no heading that names it, but its path does.
function wholeOf({ form, path, blocks }: FileProse): Block[] {
  return [...(form === "source" ? [{ id: SOURCE_TITLE_ID, text: path }] : []), ...sentOf(blocks)];
}

export function askedOf(
  file: FileProse,
  passage: readonly FileBlock[],
  {
    language,
    model,
    names,
    isAskedAgain,
  }: Pick<PassageAsked, "language" | "model" | "names" | "isAskedAgain">,
): PassageAsked {
  return {
    language,
    model,
    form: file.form,
    blocks: sentOf(passage),
    ...(names && { names }),
    ...(isAskedAgain && { isAskedAgain }),
    whole: wholeOf(file),
  };
}

export function namesAskedOf(file: FileProse, language: NamesAsked["language"]): NamesAsked {
  return { language, form: file.form, whole: wholeOf(file) };
}
