// The form in which the page asks for the translation of a passage of a file and for the file's
// names, and in which the mod says how a passage ended, with the check of each. The page and the mod
// import it, so it uses only what JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "./message";
import { PickedModel } from "./translationModel";
import { NameList } from "./translationReply";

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
  language: v.picklist(["en", "ja"], `${what}'s "language" must be "en" or "ja"`),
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
