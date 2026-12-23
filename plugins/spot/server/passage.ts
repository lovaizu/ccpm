// The form in which the page asks for the translation of a passage of a file, and in which it's
// given back, with the check of each. The page and the mod import it, so it uses only what
// JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";
import { JsonObject } from "./message";

export const TRANSLATION_MODELS = ["sonnet", "haiku"] as const;

export type TranslationModel = (typeof TRANSLATION_MODELS)[number];

const BLOCK =
  'a block of a passage must be an object of an "id", a whole number from 0, and a "text" that isn\'t blank, with a "headingLevel" from 1 to 6 where it\'s a heading';

/**
 * `id` rises down the file: a block's place among a rendered file's blocks, from 0, or the number of
 * a run's first line in the file, from 1, so that no two runs hold a line of one number.
 */
const Block = JsonObject(
  {
    id: v.pipe(v.number(BLOCK), v.integer(BLOCK), v.minValue(0, BLOCK)),
    text: v.pipe(v.string(BLOCK), v.regex(/\S/, BLOCK)),
    headingLevel: v.optional(v.pipe(v.number(BLOCK), v.minValue(1, BLOCK), v.maxValue(6, BLOCK))),
  },
  BLOCK,
);

export type Block = v.InferOutput<typeof Block>;

const NAME = 'a name must be an object of the texts "written" and "name"';

const Name = JsonObject({ written: v.string(NAME), name: v.string(NAME) }, NAME);

export type Name = v.InferOutput<typeof Name>;

const CONTEXT =
  'a passage\'s "context" must hold the blocks of the "whole" file, or those "above" and "around" it';

const Asked = JsonObject(
  {
    language: v.picklist(["en", "ja"], 'a passage\'s "language" must be "en" or "ja"'),
    model: v.picklist(TRANSLATION_MODELS, 'a passage\'s "model" must be "sonnet" or "haiku"'),
    form: v.picklist(["markdown", "source"], 'a passage\'s "form" must be "markdown" or "source"'),
    blocks: v.pipe(v.array(Block, BLOCK), v.nonEmpty("a passage must hold a block to translate")),
    /** Left out while the file has none, so that the reply names what the whole file tells of. */
    names: v.optional(v.array(Name, NAME)),
    /** `above` holds the file's title, then the headings that the passage lies under. */
    context: v.union(
      [
        JsonObject({ whole: v.array(Block, BLOCK) }),
        JsonObject({ above: v.array(Block, BLOCK), around: v.array(Block, BLOCK) }),
      ],
      CONTEXT,
    ),
  },
  "a passage must be a JSON object",
);

export type PassageAsked = v.InferOutput<typeof Asked>;

const BLOCKS =
  'a passage\'s translation must be a JSON object of "names", each a "written" and a "name", and "blocks", each an "id" and a "text"';

const Blocks = JsonObject(
  {
    names: v.array(Name, BLOCKS),
    blocks: v.array(JsonObject({ id: v.number(BLOCKS), text: v.string(BLOCKS) }, BLOCKS), BLOCKS),
  },
  BLOCKS,
);

const PIECES =
  'a passage\'s translation must be a JSON object of "names", each a "written" and a "name", and "translations", each a "lineNumber", a "prose", and a "translation"';

const Pieces = JsonObject(
  {
    names: v.array(Name, PIECES),
    /** `lineNumber` counts in the file, from 1. */
    translations: v.array(
      JsonObject(
        {
          lineNumber: v.number(PIECES),
          prose: v.string(PIECES),
          translation: v.string(PIECES),
        },
        PIECES,
      ),
      PIECES,
    ),
  },
  PIECES,
);

export type BlocksTranslated = v.InferOutput<typeof Blocks>;

export type PiecesTranslated = v.InferOutput<typeof Pieces>;

// TODO(rn@ccpm): 003 fills passageAskedOf() and blocksTranslatedOf(), and 005 piecesTranslatedOf(),
// each with parsed() of message.ts and its form above.
export function passageAskedOf(_value: unknown): PassageAsked {
  throw new Error("passageAskedOf() isn't built yet");
}

/** Of a passage asked in the form "markdown". */
export function blocksTranslatedOf(_value: unknown): BlocksTranslated {
  throw new Error("blocksTranslatedOf() isn't built yet");
}

/** Of a passage asked in the form "source". */
export function piecesTranslatedOf(_value: unknown): PiecesTranslated {
  throw new Error("piecesTranslatedOf() isn't built yet");
}
