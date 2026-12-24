import { expect, test } from "bun:test";
import {
  blocksTranslatedOf,
  passageAskedOf,
  piecesTranslatedOf,
} from "../../../../../plugins/spot/server/passage";

const TITLE = { id: 0, text: "Notes", headingLevel: 1 };
const NAMES = [{ written: "note", name: "メモ" }];
const PASSAGE = { language: "ja", form: "markdown", model: "haiku", blocks: [TITLE], names: NAMES };

test.each([
  ["the whole file", passageAskedOf, { ...PASSAGE, context: { whole: [TITLE] } }],
  [
    "what's above and around it",
    passageAskedOf,
    { ...PASSAGE, context: { above: [TITLE], around: [{ id: 1, text: "It keeps each note." }] } },
  ],
  ["blocks of HTML", passageAskedOf, { ...PASSAGE, form: "html", context: { whole: [TITLE] } }],
  [
    "its blocks' translations",
    blocksTranslatedOf,
    { names: NAMES, blocks: [{ id: 0, text: "メモ" }] },
  ],
])("Given a passage with %s, when it's read, then it comes as it was sent", (_, read, sent) => {
  const came: unknown = JSON.parse(JSON.stringify(sent));
  expect<unknown>(read(came)).toEqual(sent);
});

// TODO(rn@ccpm): 005 builds piecesTranslatedOf(), and takes `failing` off.
test.failing(
  "Given a passage with its pieces' translations, when it's read, then it comes as it was sent",
  () => {
    const sent = {
      names: [],
      translations: [{ lineNumber: 1, prose: "Notes", translation: "メモ" }],
    };
    expect(piecesTranslatedOf(JSON.parse(JSON.stringify(sent)))).toEqual(sent);
  },
);
