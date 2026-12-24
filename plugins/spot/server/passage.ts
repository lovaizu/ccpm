// The form in which the page asks for the translation of a passage of a file and for the file's
// names, and in which each is given back, with the check of each. The page and the mod import it, so
// it uses only what JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "./message";

export const TRANSLATION_MODELS = ["sonnet", "haiku"] as const;

export type TranslationModel = (typeof TRANSLATION_MODELS)[number];

const BLOCK =
  'a block of a passage must be an object of an "id", a whole number from 0, and a "text" that isn\'t blank, with a "headingLevel" from 1 to 6 where it\'s a heading';

/**
 * `id` rises down the file. A block of a rendered file is one line that hard line breaks part, and
 * its id is its place among them, from 0. A run's is the number of its first line in the file, from
 * 1, so that no two runs hold a line of one number.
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

/** Of the block that holds a source's path, before the first of its lines. */
export const SOURCE_TITLE_ID = 0;

const NAME = 'a name must be an object of the texts "written" and "name"';

export const Name = JsonObject({ written: v.string(NAME), name: v.string(NAME) }, NAME);

export type Name = v.InferOutput<typeof Name>;

const fileFields = (what: string) => ({
  language: v.picklist(["en", "ja"], `${what}'s "language" must be "en" or "ja"`),
  form: v.picklist(
    ["markdown", "html", "source"],
    `${what}'s "form" must be "markdown", "html", or "source"`,
  ),
  whole: v.array(Block, `${what}'s "whole" must hold the blocks of the whole file`),
});

const Asked = JsonObject(
  {
    ...fileFields("a passage"),
    model: v.picklist(TRANSLATION_MODELS, 'a passage\'s "model" must be "sonnet" or "haiku"'),
    blocks: v.pipe(v.array(Block, BLOCK), v.nonEmpty("a passage must hold a block to translate")),
    names: v.optional(v.array(Name, NAME)),
  },
  "a passage must be a JSON object",
);

export type PassageAsked = v.InferOutput<typeof Asked>;

const NamesAsked = JsonObject(
  fileFields("a request for names"),
  "a request for names must be a JSON object",
);

export type NamesAsked = v.InferOutput<typeof NamesAsked>;

const BLOCKS =
  'a passage\'s translation must be a JSON object of "blocks", each an "id" and a "text"';

export const BlockTranslated = JsonObject({ id: v.number(BLOCKS), text: v.string(BLOCKS) }, BLOCKS);

const Blocks = JsonObject({ blocks: v.array(BlockTranslated, BLOCKS) }, BLOCKS);

const PIECES =
  'a passage\'s translation must be a JSON object of "translations", each a "lineNumber", a "prose", and a "translation"';

/** `lineNumber` counts in the file, from 1. */
export const PieceTranslated = JsonObject(
  { lineNumber: v.number(PIECES), prose: v.string(PIECES), translation: v.string(PIECES) },
  PIECES,
);

export type PieceTranslated = v.InferOutput<typeof PieceTranslated>;

const Pieces = JsonObject({ translations: v.array(PieceTranslated, PIECES) }, PIECES);

const NAMES = 'a file\'s names must be a JSON object of "names", each a "written" and a "name"';

const Names = JsonObject({ names: v.array(Name, NAMES) }, NAMES);

const ENDED = 'a passage\'s end must be a JSON object, with the text "unreadable" where it has one';

const Ended = JsonObject({ unreadable: v.optional(v.string(ENDED)) }, ENDED);

/**
 * What the mod answers a passage with once each of its parts has gone to the page. `unreadable` says
 * what of the model's reply broke the shape that it was asked for.
 */
export type PassageEnded = v.InferOutput<typeof Ended>;

export function passageAskedOf(value: unknown): PassageAsked {
  return parsed(Asked, value);
}

export function namesAskedOf(value: unknown): NamesAsked {
  return parsed(NamesAsked, value);
}

/** Refuses a model's reply that isn't in the shape that a passage of `form` was asked for in. */
export function checkReply(form: PassageAsked["form"], reply: unknown): void {
  parsed(form === "source" ? Pieces : Blocks, reply);
}

/** A part of the answer to a passage asked in the form "markdown" or "html". */
export function blocksPartOf(value: unknown): v.InferOutput<typeof BlockTranslated>[] {
  return parsed(v.array(BlockTranslated, BLOCKS), value);
}

/** A part of the answer to a passage asked in the form "source". */
export function piecesPartOf(value: unknown): PieceTranslated[] {
  return parsed(v.array(PieceTranslated, PIECES), value);
}

export function passageEndedOf(value: unknown): PassageEnded {
  return parsed(Ended, value);
}

export function namesCameOf(value: unknown): Name[] {
  return parsed(Names, value).names;
}
