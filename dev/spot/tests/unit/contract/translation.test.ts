import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import {
  namesAskedOf,
  passageAskedOf,
  passageEndedOf,
  blocksPartOf,
  namesCameOf,
  piecesPartOf,
} from "../../../../../plugins/spot/contract/translation";
import { thrown } from "../thrown";

const TITLE = { id: 0, text: "Notes", headingLevel: 1 };
const NAMES = [{ written: "note", name: "メモ" }];
const FILE = { language: "ja", form: "markdown", whole: [TITLE] };
const PASSAGE = { ...FILE, model: "haiku", blocks: [TITLE] };

test.each([
  ["a passage with the file's names", passageAskedOf, { ...PASSAGE, names: NAMES }],
  ["a passage of HTML with no names", passageAskedOf, { ...PASSAGE, form: "html" }],
  ["what a reply left out", passageAskedOf, { ...PASSAGE, isAskedAgain: true }],
  ["a request for a file's names", namesAskedOf, FILE],
  ["a part of blocks", blocksPartOf, [{ id: 0, text: "メモ" }]],
  ["a part of pieces", piecesPartOf, [{ lineNumber: 1, prose: "Notes", translation: "メモ" }]],
  ["the end of a whole reply", passageEndedOf, {}],
  ["the end of a reply out of its shape", passageEndedOf, { unreadable: "not in its shape" }],
])("Given %s, when it's read, then it comes as it was sent", (_, read, sent) => {
  const came: unknown = JSON.parse(JSON.stringify(sent));
  expect<unknown>(read(came)).toEqual(sent);
});

test("Given a file's names, when they're read, then the list alone is given", () => {
  expect(namesCameOf({ names: NAMES })).toEqual(NAMES);
});

const BLOCK =
  'a block of a passage must be an object of an "id", a whole number from 0, and a "text" that isn\'t blank, with a "headingLevel" from 1 to 6 where it\'s a heading';

test.each([
  ["a blank text", { id: 1, text: " \n" }, `${BLOCK}, not " \\n" at blocks.0.text`],
  ["an id below 0", { id: -1, text: "Notes" }, `${BLOCK}, not -1 at blocks.0.id`],
])(
  "Given a passage's block with %s, when it's read, then it refuses, naming the block's form",
  (_, block, message) => {
    expect(thrown(() => passageAskedOf({ ...PASSAGE, blocks: [block] }))).toEqual({
      type: WrongMessage,
      message,
    });
  },
);
