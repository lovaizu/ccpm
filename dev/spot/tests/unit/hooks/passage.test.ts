import { expect, test } from "bun:test";
import {
  guideOf,
  passageRequest,
  passageTranslated,
} from "../../../../../plugins/spot/hooks/translate";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import { thrown } from "../thrown";
import recorded from "./recorded/claude-code-2.1.357.json";
import recordedSource from "./recorded/claude-code-2.1.358.json";

// What each system prompt tells is read by the user in the translations that it gives.
const MARKDOWN_GUIDE = guideOf({ form: "markdown", language: "ja" });
const HTML_GUIDE = guideOf({ form: "html", language: "ja" });
const SOURCE_GUIDE = guideOf({ form: "source", language: "ja" });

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
  'calling each thing and wording each label as <names> gives it. In "names", give the name in Japanese of each thing that the blocks name and <names> lacks, where the rest of the document names it too; else leave it empty.';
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

test.each([
  [
    "a file with no names yet, for Sonnet",
    { model: "sonnet", blocks: [TITLE, FIRST], context: { whole: [TITLE, FIRST, PICK] } },
    {
      model: "sonnet",
      effort: "low",
      prompt: `${DOCUMENT}
First, in "names", give the one name in Japanese that each thing which this document names in several places takes through all of it, from its first block to its last, and the one wording of each label that opens lines in several places, such as "Note:", so that others who translate the rest write the same. Leave out what stays as written. Then translate the blocks 0, 1 into Japanese by those names. Reply with each of them, by its id, and no other block.`,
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

test("Given a passage of an HTML file, when the model is asked, then it's told that the blocks are HTML, a heading by its level, with no mark of Markdown", () => {
  const text = "It keeps <b>each</b> note.";
  const asked = {
    language: "ja",
    form: "html",
    model: "sonnet",
    blocks: [{ id: 1, text }],
    names: NAMES,
    context: { above: [TITLE], around: [PICK] },
  };
  expect<unknown>(passageRequest(asked)).toEqual({
    model: "sonnet",
    effort: "low",
    system: HTML_GUIDE,
    maxTokens: 64000,
    schema: BLOCKS_REPLY,
    prompt: `<headings_above>
<block id="0" heading="1">Notes</block>
</headings_above>
<blocks_around>
<block id="2">A pick names its lines.</block>
</blocks_around>
<names>
note = メモ
</names>
<blocks_to_translate>
<block id="1">${text}</block>
</blocks_to_translate>

Translate each block of <blocks_to_translate> into Japanese, ${TO_NAMED} Reply with each of them, by its id, and no other.`,
  });
});

const PIECES_REPLY = objectOf({
  names: NAMES_REPLY,
  translations: listOf(
    objectOf({ lineNumber: { type: "integer" }, prose: STRING, translation: STRING }),
  ),
});

test("Given a passage of a code file, when the model is asked, then each line of a run goes with its number in the file, and the pieces of prose are asked for", () => {
  const asked = {
    language: "ja",
    form: "source",
    model: "sonnet",
    names: NAMES,
    blocks: [{ id: 12, text: "// It keeps each note.\nrun();" }],
    context: { above: [{ id: 0, text: "src/notes.ts" }], around: [{ id: 9, text: "// Notes" }] },
  };
  expect<unknown>(passageRequest(asked)).toEqual({
    model: "sonnet",
    effort: "low",
    system: SOURCE_GUIDE,
    maxTokens: 64000,
    schema: PIECES_REPLY,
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
});

test("Given a passage of a code file with no names yet, when the model is asked, then the whole file goes, and the passage's runs are named by their lines too", () => {
  const runs = [
    { id: 1, text: "// Notes" },
    { id: 3, text: '// Answers "yes" from C:\\temp.\nrun();' },
  ];
  const context = {
    whole: [{ id: 0, text: "src/notes.ts" }, ...runs, { id: 6, text: "stop();" }],
  };
  const asked = { language: "ja", form: "source", model: "haiku", blocks: runs, context };
  expect<unknown>(passageRequest(asked)).toEqual({
    model: "haiku",
    effort: "high",
    thinking: true,
    system: SOURCE_GUIDE,
    maxTokens: 64000,
    schema: PIECES_REPLY,
    prompt: `<document>
<block id="0">src/notes.ts</block>
<block id="1">
1→// Notes
</block>
<block id="3">
3→// Answers "yes" from C:\\temp.
4→run();
</block>
<block id="6">
6→stop();
</block>
</document>

First, in "names", give the one name in Japanese that each thing which this document names in several places takes through all of it, from its first block to its last, and the one wording of each label that opens lines in several places, such as "Note:", so that others who translate the rest write the same. Leave out what stays as written. Then translate the prose in the blocks 1 (lines 1 to 1), 3 (lines 3 to 4) into Japanese by those names. Reply with each piece of their prose, by its line's number, and none of any other block.`,
  });
});

test("Given a passage with no block, when the model is asked, then the passage is refused, saying what it must hold", () => {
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
});

const BY_SONNET = recorded.calls["model.complete, a passage of a file with no names, by Sonnet"];
const BY_HAIKU = recorded.calls["model.complete, a passage with the file's names, by Haiku"];

const completedOf = ({ text }: { text: string }) => ({ isAnswered: true as const, text });

test("Given Sonnet's reply that holds a heading with its marks and a paragraph, when it's read, then the names go back, the heading without its marks, and the paragraph as it came", () => {
  expect(passageTranslated(completedOf(BY_SONNET.result), BY_SONNET.asked)).toEqual({
    names: NAMES,
    blocks: [
      { id: 0, text: "メモ" },
      { id: 1, text: "それぞれのメモを保持します。" },
    ],
  });
});

test("Given Haiku's reply to a passage whose things all have names, when it's read, then its block goes back with no name", () => {
  expect(passageTranslated(completedOf(BY_HAIKU.result), BY_HAIKU.asked)).toEqual({
    names: [],
    blocks: [{ id: 2, text: "ピックは、自身の行に名前を付けます。" }],
  });
});

test("Given a reply that holds a block that the passage didn't ask for, when it's read, then that block doesn't go back", () => {
  const asked = { ...BY_SONNET.asked, blocks: [FIRST] };
  expect(passageTranslated(completedOf(BY_SONNET.result), asked)).toEqual({
    names: NAMES,
    blocks: [{ id: 1, text: "それぞれのメモを保持します。" }],
  });
});

const OF_CODE = recordedSource.calls["model.complete, a passage of a code file, by Sonnet"];

test.each([
  ["a passage of a code file", OF_CODE.asked.blocks],
  ["a passage that doesn't hold a piece's line", [{ id: 13, text: "run();" }]],
])(
  "Given a reply to %s, when it's read, then its pieces go back by their lines' numbers in the file",
  (_, blocks) => {
    expect(passageTranslated(completedOf(OF_CODE.result), { ...OF_CODE.asked, blocks })).toEqual({
      names: [],
      translations: [
        {
          lineNumber: 12,
          prose: "It keeps each note.",
          translation: "すべてのメモを保持します。",
        },
      ],
    });
  },
);

test("Given a reply to a passage of a code file with a piece that has no line's number, when it's read, then the page is told what a piece must hold", () => {
  const reply = { names: [], translations: [{ prose: "It stops.", translation: "止まります。" }] };
  expect(passageTranslated(completedOf({ text: JSON.stringify(reply) }), OF_CODE.asked)).toEqual({
    error:
      'spot: a passage\'s translation must be a JSON object of "names", each a "written" and a "name", and "translations", each a "lineNumber", a "prose", and a "translation", not left out at translations.0.lineNumber',
  });
});

test.each([
  [
    "no answer",
    { isAnswered: false as const, reason: "aborted" },
    "spot: Claude Haiku didn't translate the passage: aborted",
  ],
  [
    "a reply cut short",
    completedOf({ text: BY_HAIKU.result.text.slice(0, 16) }),
    'spot: a passage\'s translation must be a JSON object of "names", each a "written" and a "name", and "blocks", each an "id" and a "text", not "{\\"names\\":[],\\"blo"',
  ],
])("Given %s, when it's read, then the page is told why", (_, completed, error) => {
  expect(passageTranslated(completed, BY_HAIKU.asked)).toEqual({ error });
});
