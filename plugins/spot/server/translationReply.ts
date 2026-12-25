// The shape of what a model writes back of a file, its translation or its names: what the model is
// told of it, and how the mod and the page check it. Both import it, so it uses only what JavaScript
// and the plugin's own files have.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "./message";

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
