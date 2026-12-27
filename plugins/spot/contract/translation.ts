// What is asked of a model for a passage of a file and for its names, what comes back, and the
// number of the way of asking.
import * as v from "../packages/valibot.js";
import { PickedLanguage } from "./languages";
import { JsonObject, parsed } from "./message";
import { PickedModel } from "./models";

// Raise it with each change of what the mod asks a model for a passage, of which blocks the page
// sends, or of what a reply must hold to be kept, after which the translations that a browser kept
// before should go again.
export const WAY_OF_PASSAGES = 10;

// Raise it as that, for the names.
export const WAY_OF_NAMES = 5;

// Short, so that the top of the file comes soonest. The page cuts a source's runs by it too.
export const FIRST_PASSAGE_CHARS = 900;

type JsonSchema = Record<string, unknown>;

// The API takes a schema only where each object of it allows no field beyond its own.
function objectOf(properties: Record<string, JsonSchema>): JsonSchema {
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

function listOf(properties: Record<string, JsonSchema>): JsonSchema {
  return { type: "array", items: objectOf(properties) };
}

/**
 * `inWords` goes in the system prompt beside `schema`, as a request goes without its schema where
 * the provider, the model, or the organization takes none.
 */
export type TranslationReply = {
  inWords: string;
  schema: JsonSchema;
  check: (reply: unknown) => void;
};

const BLOCKS =
  'a passage\'s translation must be a JSON object of "blocks", each an "id" and a "text"';

export const BlockTranslated = JsonObject({ id: v.number(BLOCKS), text: v.string(BLOCKS) }, BLOCKS);

const Blocks = JsonObject({ blocks: v.array(BlockTranslated, BLOCKS) }, BLOCKS);

export const BLOCKS_REPLY: TranslationReply = {
  inWords: `Reply with a JSON object alone: "blocks", a list of objects of "id", a block's id, and "text", its translation.`,
  schema: objectOf({ blocks: listOf({ id: { type: "integer" }, text: { type: "string" } }) }),
  check: (reply) => void parsed(Blocks, reply),
};

export function blocksPartOf(value: unknown): v.InferOutput<typeof BlockTranslated>[] {
  return parsed(v.array(BlockTranslated, BLOCKS), value);
}

const PIECES =
  'a passage\'s translation must be a JSON object of "translations", each a "lineNumber", a "prose", and a "translation"';

/** `lineNumber` counts in the source as the page sends it, from 1. */
export const PieceTranslated = JsonObject(
  { lineNumber: v.number(PIECES), prose: v.string(PIECES), translation: v.string(PIECES) },
  PIECES,
);

export type PieceTranslated = v.InferOutput<typeof PieceTranslated>;

const Pieces = JsonObject({ translations: v.array(PieceTranslated, PIECES) }, PIECES);

// How to split the prose is asked for here, not in the passage's task, as Haiku plans its reply first
// where the task ends with such words, though it's told not to, and the user waits for the first
// piece.
export const PIECES_REPLY: TranslationReply = {
  inWords: `Reply with a JSON object alone: "translations", a list of objects of "lineNumber", the number of the piece's line, "prose", the piece as the line holds it, and "translation", its translation. Where nothing is left to translate, give an empty "translations". Give the prose of each line on its own, copied from that line alone: a sentence that runs over three lines is three pieces, never one.`,
  schema: objectOf({
    translations: listOf({
      lineNumber: { type: "integer" },
      prose: { type: "string" },
      translation: { type: "string" },
    }),
  }),
  check: (reply) => void parsed(Pieces, reply),
};

export function piecesPartOf(value: unknown): PieceTranslated[] {
  return parsed(v.array(PieceTranslated, PIECES), value);
}

const NAME = 'a name must be an object of the texts "written" and "name"';

const Name = JsonObject({ written: v.string(NAME), name: v.string(NAME) }, NAME);

export type Name = v.InferOutput<typeof Name>;

export const NameList = v.array(Name, NAME);

const NAMES = 'a file\'s names must be a JSON object of "names", each a "written" and a "name"';

const Names = JsonObject({ names: v.array(Name, NAMES) }, NAMES);

/** `inWords` takes what a name's "written" is. */
export const NAMES_REPLY = {
  inWords: (written: string) =>
    `Reply with a JSON object alone: "names", a list of objects of "written", ${written}, and "name", its name in your translation.`,
  schema: objectOf({ names: listOf({ written: { type: "string" }, name: { type: "string" } }) }),
};

export function namesCameOf(value: unknown): Name[] {
  return parsed(Names, value).names;
}

const BLOCK =
  'a block of a passage must be an object of an "id", a whole number from 0, and a "text" that isn\'t blank, with a "headingLevel" from 1 to 6 where it\'s a heading';

/**
 * `id` rises down the file. A block of a rendered file is one line that hard line breaks part, and
 * its id is its place among them, from 0. A run's is the number of its first line in the source as
 * the page sends it, where wrapped prose is joined, from 1, so that no two runs hold a line of
 * one number.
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

const fileFields = (what: string) => ({
  language: PickedLanguage(`${what}'s "language" must be "en" or "ja"`),
  form: v.picklist(
    ["markdown", "html", "source"],
    `${what}'s "form" must be "markdown", "html", or "source"`,
  ),
  whole: v.array(Block, `${what}'s "whole" must hold the blocks of the whole file`),
});

/** `isAskedAgain` for what the reply to a passage left out of it. */
const Asked = JsonObject(
  {
    ...fileFields("a passage"),
    model: PickedModel('a passage\'s "model"'),
    blocks: v.pipe(v.array(Block, BLOCK), v.nonEmpty("a passage must hold a block to translate")),
    names: v.optional(NameList),
    isAskedAgain: v.optional(
      v.boolean('a passage\'s "isAskedAgain" must be true or false, or left out'),
    ),
  },
  "a passage must be a JSON object",
);

export type PassageAsked = v.InferOutput<typeof Asked>;

const NamesAsked = JsonObject(
  fileFields("a request for names"),
  "a request for names must be a JSON object",
);

export type NamesAsked = v.InferOutput<typeof NamesAsked>;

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

export function passageEndedOf(value: unknown): PassageEnded {
  return parsed(Ended, value);
}
