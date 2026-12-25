import { expect, test } from "bun:test";
import {
  namesAskedOf,
  passageAskedOf,
  passageEndedOf,
} from "../../../../../plugins/spot/server/passage";
import {
  blocksPartOf,
  namesCameOf,
  piecesPartOf,
} from "../../../../../plugins/spot/server/translationReply";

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
