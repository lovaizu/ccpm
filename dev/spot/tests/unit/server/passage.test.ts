import { expect, test } from "bun:test";
import {
  blocksTranslatedOf,
  passageAskedOf,
  piecesTranslatedOf,
} from "../../../../../plugins/spot/server/passage";

// TODO(rn@ccpm): 003 and 005 build the checks, as passage.ts says, and take `failing` off here.
const TITLE = { id: 0, text: "Notes", headingLevel: 1 };
const NAMES = [{ written: "note", name: "メモ" }];
const PASSAGE = { language: "ja", form: "markdown", model: "haiku", blocks: [TITLE], names: NAMES };

test.failing.each([
  ["the whole file", passageAskedOf, { ...PASSAGE, context: { whole: [TITLE] } }],
  [
    "what's above and around it",
    passageAskedOf,
    { ...PASSAGE, context: { above: [TITLE], around: [{ id: 1, text: "It keeps each note." }] } },
  ],
  [
    "its blocks' translations",
    blocksTranslatedOf,
    { names: NAMES, blocks: [{ id: 0, text: "メモ" }] },
  ],
  [
    "its pieces' translations",
    piecesTranslatedOf,
    { names: [], translations: [{ lineNumber: 1, prose: "Notes", translation: "メモ" }] },
  ],
])("Given a passage with %s, when it's read, then it comes as it was sent", (_, read, sent) => {
  const came: unknown = JSON.parse(JSON.stringify(sent));
  expect<unknown>(read(came)).toEqual(sent);
});
