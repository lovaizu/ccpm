// Which blocks of a file go to the model together, and in what form with the whole file.
import {
  type Block,
  type NamesAsked,
  type PassageAsked,
  SOURCE_TITLE_ID,
  type TranslationModel,
} from "../../../../plugins/spot/server/passage";

export const HARD_LINE_BREAK = "<br>";

/**
 * `lines` are those that hard line breaks part the block's text into. The ids from the block's own
 * on are theirs, one for each.
 */
export type FileBlock = Block & { lines?: readonly string[] };

/**
 * `blocks` go in their order down the page. `words` are a rendered file's without its marks, where
 * most letters are prose, and left out for a source, whose code and keys would outnumber its prose.
 */
export type FileProse = {
  path: string;
  form: PassageAsked["form"];
  blocks: readonly FileBlock[];
  words?: readonly string[];
};

// As in the trials of 2026-12-24. The first passage is short, so that the top of the file comes
// soonest. Each passage reads the whole file from the API's cache, which costs little by Haiku, so
// its others are short too, and Sonnet's longer.
export const FIRST_PASSAGE_CHARS = 900;

export const PASSAGE_CHARS: Readonly<Record<TranslationModel, number>> = {
  sonnet: 5000,
  haiku: FIRST_PASSAGE_CHARS,
};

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

/** `shown` holds as written each line that didn't come. Undefined where none did. */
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
  { language, model, names }: Pick<PassageAsked, "language" | "model" | "names">,
): PassageAsked {
  return {
    language,
    model,
    form: file.form,
    blocks: sentOf(passage),
    ...(names && { names }),
    whole: wholeOf(file),
  };
}

export function namesAskedOf(file: FileProse, language: NamesAsked["language"]): NamesAsked {
  return { language, form: file.form, whole: wholeOf(file) };
}
