import { expect, test } from "bun:test";
import {
  markdownGuideOf,
  passageRequest,
  passageTranslated,
  sourceGuideOf,
} from "../../../../../plugins/spot/hooks/translate";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import { thrown } from "../thrown";

// TODO(rn@ccpm): each case is `failing` until the task that its mark names builds what it checks,
// and then loses the word. 003 puts replies of the real models, recorded by $.model.complete, in
// place of the answers written by hand below, and 005 does so for a source's.

// What each system prompt tells is read by the user in the translations that it gives.
const MARKDOWN_GUIDE = markdownGuideOf("ja");
const SOURCE_GUIDE = sourceGuideOf("ja");

const TITLE = { id: 0, text: "Notes", headingLevel: 1 };
const FIRST = { id: 1, text: "It keeps each note." };
const PICK = { id: 2, text: "A pick names its lines." };
const NAMES = [{ written: "note", name: "メモ" }];

const objectOf = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const listOf = (items: unknown) => ({ type: "array", items });
const STRING = { type: "string" };
const NAMES_REPLY = listOf(objectOf({ written: STRING, name: STRING }));
const BLOCKS_REPLY = objectOf({
  names: NAMES_REPLY,
  blocks: listOf(objectOf({ id: { type: "integer" }, text: STRING })),
});

const TO_NAMED =
  'calling each thing by its name in <names>. In "names", give the name in Japanese of each thing that the blocks name and <names> lacks, where the rest of the document names it too; else leave it empty.';
const PASSAGE = `<names>
note = メモ
</names>
<blocks_to_translate>
<block id="2">A pick names its lines.</block>
</blocks_to_translate>

Translate each block of <blocks_to_translate> into Japanese, ${TO_NAMED} Reply with each of them, by its id, and no other.`;
const DOCUMENT = `<document>
<block id="0"># Notes</block>
<block id="1">It keeps each note.</block>
<block id="2">A pick names its lines.</block>
</document>
`;

// 003
test.failing.each([
  [
    "a file with no names yet, for Sonnet",
    { model: "sonnet", blocks: [TITLE, FIRST], context: { whole: [TITLE, FIRST, PICK] } },
    {
      model: "sonnet",
      effort: "low",
      prompt: `${DOCUMENT}
First, in "names", give the one name in Japanese that each thing which this document names in several places takes through all of it, from its first block to its last, so that others who translate the rest call it the same. Leave out what stays as written. Then translate the blocks 0, 1 into Japanese by those names. Reply with each of them, by its id, and no other block.`,
    },
  ],
  [
    "a file with names, for Sonnet",
    {
      model: "sonnet",
      blocks: [PICK],
      names: NAMES,
      context: { above: [TITLE], around: [FIRST] },
    },
    {
      model: "sonnet",
      effort: "low",
      prompt: `<headings_above>
<block id="0"># Notes</block>
</headings_above>
<blocks_around>
<block id="1">It keeps each note.</block>
</blocks_around>
${PASSAGE}`,
    },
  ],
  [
    "a file with names, for Haiku",
    { model: "haiku", blocks: [PICK], names: NAMES, context: { whole: [TITLE, FIRST, PICK] } },
    { model: "haiku", effort: "high", thinking: true, prompt: `${DOCUMENT}${PASSAGE}` },
  ],
])(
  "Given a passage of %s, when the model is asked, then it's asked at its own effort, with the context and the names that came, each block by its id",
  (_, asked, request) => {
    expect<unknown>(passageRequest({ language: "ja", form: "markdown", ...asked })).toEqual({
      ...request,
      system: MARKDOWN_GUIDE,
      maxTokens: 64000,
      schema: BLOCKS_REPLY,
    });
  },
);

// 005
test.failing(
  "Given a passage of a code file, when the model is asked, then each line of a run goes with its number in the file, and the pieces of prose are asked for",
  () => {
    const asked = {
      language: "ja",
      form: "source",
      model: "sonnet",
      names: NAMES,
      blocks: [{ id: 12, text: "// It keeps each note.\nrun();" }],
      context: { above: [{ id: 0, text: "src/notes.ts" }], around: [{ id: 9, text: "// Notes" }] },
    };
    expect(passageRequest(asked)).toEqual({
      model: "sonnet",
      effort: "low",
      system: SOURCE_GUIDE,
      maxTokens: 64000,
      schema: objectOf({
        names: NAMES_REPLY,
        translations: listOf(
          objectOf({ lineNumber: { type: "integer" }, prose: STRING, translation: STRING }),
        ),
      }),
      prompt: `<headings_above>
<block id="0">src/notes.ts</block>
</headings_above>
<blocks_around>
<block id="9">
9→// Notes
</block>
</blocks_around>
<names>
note = メモ
</names>
<blocks_to_translate>
<block id="12">
12→// It keeps each note.
13→run();
</block>
</blocks_to_translate>

Translate the prose in each block of <blocks_to_translate> into Japanese, ${TO_NAMED} Reply with each piece of their prose, by its line's number, and none of any other block.`,
    });
  },
);

// 003
test.failing(
  "Given a passage with no block, when the model is asked, then the passage is refused, saying what it must hold",
  () => {
    const asked = {
      language: "ja",
      form: "markdown",
      model: "sonnet",
      blocks: [],
      context: { whole: [TITLE] },
    };
    expect(thrown(() => passageRequest(asked))).toEqual({
      type: WrongMessage,
      message: "a passage must hold a block to translate, not []",
    });
  },
);

const ASKED = {
  language: "ja",
  form: "markdown",
  model: "haiku",
  blocks: [TITLE, FIRST],
  context: { whole: [TITLE, FIRST, PICK] },
};

const answered = (reply: unknown) => ({ isAnswered: true as const, text: JSON.stringify(reply) });

// 003
test.failing(
  "Given a reply that holds a heading with its marks, a paragraph, and a block that the passage didn't ask for, when it's read, then the heading goes back without its marks, the paragraph as it came, and the other block not at all",
  () => {
    const reply = answered({
      names: NAMES,
      blocks: [
        { id: 0, text: "# メモ帳" },
        { id: 1, text: "各メモを残します。" },
        { id: 2, text: "指定箇所は行を示します。" },
      ],
    });
    expect(passageTranslated(reply, ASKED)).toEqual({
      names: NAMES,
      blocks: [
        { id: 0, text: "メモ帳" },
        { id: 1, text: "各メモを残します。" },
      ],
    });
  },
);

// 005
test.failing(
  "Given a reply to a passage of a code file, when it's read, then its pieces go back by their lines' numbers in the file, one whose line the passage doesn't hold among them",
  () => {
    const reply = {
      names: [],
      translations: [
        { lineNumber: 12, prose: "It keeps each note.", translation: "各メモを残します。" },
        { lineNumber: 14, prose: "It stops.", translation: "止まります。" },
      ],
    };
    const asked = {
      ...ASKED,
      form: "source",
      blocks: [{ id: 12, text: "// It keeps each note." }],
    };
    expect(passageTranslated(answered(reply), asked)).toEqual(reply);
  },
);

// 003
test.failing.each([
  [
    "no answer",
    { isAnswered: false as const, reason: "aborted" },
    "spot: Claude Haiku didn't translate the passage: aborted",
  ],
  [
    "a reply cut short",
    { isAnswered: true as const, text: '{"names":[],"blo' },
    'spot: a passage\'s translation must be a JSON object of "names", each a "written" and a "name", and "blocks", each an "id" and a "text", not "{\\"names\\":[],\\"blo"',
  ],
])("Given %s, when it's read, then the page is told why", (_, completed, error) => {
  expect(passageTranslated(completed, ASKED)).toEqual({ error });
});
