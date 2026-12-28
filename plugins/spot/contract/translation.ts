import * as v from "../packages/valibot.js";
import { PickedLanguage } from "./languages";
import { JsonObject, parsed } from "./message";
import { PickedModel } from "./models";

export const WAY_OF_PASSAGES = 10;

export const WAY_OF_NAMES = 5;

export const FIRST_PASSAGE_CHARS = 900;

type JsonSchema = Record<string, unknown>;

function closedObjectOf(properties: Record<string, JsonSchema>): JsonSchema {
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

function listOf(properties: Record<string, JsonSchema>): JsonSchema {
  return { type: "array", items: closedObjectOf(properties) };
}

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
  schema: closedObjectOf({ blocks: listOf({ id: { type: "integer" }, text: { type: "string" } }) }),
  check: (reply) => void parsed(Blocks, reply),
};

export function blocksPartOf(value: unknown): v.InferOutput<typeof BlockTranslated>[] {
  return parsed(v.array(BlockTranslated, BLOCKS), value);
}

const PIECES =
  'a passage\'s translation must be a JSON object of "translations", each a "lineNumber", a "prose", and a "translation"';

const lineNumberFrom1InSentSource = v.number(PIECES);

export const PieceTranslated = JsonObject(
  {
    lineNumber: lineNumberFrom1InSentSource,
    prose: v.string(PIECES),
    translation: v.string(PIECES),
  },
  PIECES,
);

export type PieceTranslated = v.InferOutput<typeof PieceTranslated>;

const Pieces = JsonObject({ translations: v.array(PieceTranslated, PIECES) }, PIECES);

export const PIECES_REPLY: TranslationReply = {
  inWords: `Reply with a JSON object alone: "translations", a list of objects of "lineNumber", the number of the piece's line, "prose", the piece as the line holds it, and "translation", its translation. Where nothing is left to translate, give an empty "translations". Give the prose of each line on its own, copied from that line alone: a sentence that runs over three lines is three pieces, never one.`,
  schema: closedObjectOf({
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

export const NAMES_REPLY = {
  inWords: (written: string) =>
    `Reply with a JSON object alone: "names", a list of objects of "written", ${written}, and "name", its name in your translation.`,
  schema: closedObjectOf({
    names: listOf({ written: { type: "string" }, name: { type: "string" } }),
  }),
};

export function namesCameOf(value: unknown): Name[] {
  return parsed(Names, value).names;
}

const BLOCK =
  'a block of a passage must be an object of an "id", a whole number from 0, and a "text" that isn\'t blank, with a "headingLevel" from 1 to 6 where it\'s a heading';

const idRisingDownFileFrom0 = v.pipe(v.number(BLOCK), v.integer(BLOCK), v.minValue(0, BLOCK));

const Block = JsonObject(
  {
    id: idRisingDownFileFrom0,
    text: v.pipe(v.string(BLOCK), v.regex(/\S/, BLOCK)),
    headingLevel: v.optional(v.pipe(v.number(BLOCK), v.minValue(1, BLOCK), v.maxValue(6, BLOCK))),
  },
  BLOCK,
);

export type Block = v.InferOutput<typeof Block>;

export const SOURCE_TITLE_ID = 0;

const fileFields = (what: string) => ({
  language: PickedLanguage(`${what}'s "language" must be "en" or "ja"`),
  form: v.picklist(
    ["markdown", "html", "source"],
    `${what}'s "form" must be "markdown", "html", or "source"`,
  ),
  whole: v.array(Block, `${what}'s "whole" must hold the blocks of the whole file`),
});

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
