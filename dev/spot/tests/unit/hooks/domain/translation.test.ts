import { expect, test } from "bun:test";
import {
  guideOf,
  namesCame,
  namesRequest,
  passageEnded,
  passagePartsOf,
  passageRequest,
} from "../../../../../../plugins/spot/hooks/domain/translation";
import { WrongMessage } from "../../../../../../plugins/spot/contract/message";
import { WAY_OF_NAMES, WAY_OF_PASSAGES } from "../../../../../../plugins/spot/contract/translation";
import { thrown } from "../../thrown";
import recorded from "../recorded/claude-code-2.1.358.json";

const TITLE = { id: 0, text: "Notes", headingLevel: 1 };
const FIRST = { id: 1, text: "It keeps each note." };
const PICK = { id: 2, text: "A pick names its lines." };
const WHOLE = [TITLE, FIRST, PICK];
const NAMES = [{ written: "note", name: "メモ" }];

const objectOf = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const listOf = (items: unknown) => ({ type: "array", items });
const STRING = { type: "string" };
const BLOCKS_REPLY = objectOf({
  blocks: listOf(objectOf({ id: { type: "integer" }, text: STRING })),
});
const PIECES_REPLY = objectOf({
  translations: listOf(
    objectOf({ lineNumber: { type: "integer" }, prose: STRING, translation: STRING }),
  ),
});

const systemOf = (form: "markdown" | "html" | "source", shape: string) =>
  `${guideOf({ form, language: "ja" })}\n\nReply with a JSON object alone: ${shape}`;
const passageSystemOf = (form: "markdown" | "html" | "source", shape: string) =>
  `${systemOf(form, shape)}\n\nWrite the reply straight away, with no planning first.`;
const BLOCKS_SHAPE =
  '"blocks", a list of objects of "id", a block\'s id, and "text", its translation.';
const PIECES_SHAPE =
  '"translations", a list of objects of "lineNumber", the number of the piece\'s line, "prose", the piece as the line holds it, and "translation", its translation. Where nothing is left to translate, give an empty "translations". Give the prose of each line on its own, copied from that line alone: a sentence that runs over three lines is three pieces, never one.';

const MARKDOWN = { language: "ja", form: "markdown", whole: WHOLE };
const DOCUMENT = `<document>
<block id="0"># Notes</block>
<block id="1">It keeps each note.</block>
<block id="2">A pick names its lines.</block>
</document>
`;

test.each([
  [
    "with no names yet, for Sonnet",
    { model: "sonnet", blocks: [TITLE, FIRST] },
    `<blocks_to_translate>
<block id="0"># Notes</block>
<block id="1">It keeps each note.</block>
</blocks_to_translate>

Translate each block of <blocks_to_translate> into Japanese, as a part of the translation of the whole <document>. Reply with each of them, by its id, and no other.`,
  ],
  [
    "with names, for Haiku",
    { model: "haiku", blocks: [PICK], names: NAMES },
    `<names>
note = メモ
</names>
<blocks_to_translate>
<block id="2">A pick names its lines.</block>
</blocks_to_translate>

Translate each block of <blocks_to_translate> into Japanese, as a part of the translation of the whole <document>, calling each thing and wording each label as <names> gives it. Reply with each of them, by its id, and no other.`,
  ],
])(
  "Given a passage of a Markdown file %s, when the model is asked, then the whole file goes first, for the cache, and then the passage",
  (_, asked, passage) => {
    expect<unknown>(passageRequest({ ...MARKDOWN, ...asked })).toEqual({
      model: asked.model,
      effort: "low",
      system: passageSystemOf("markdown", BLOCKS_SHAPE),
      prompt: [{ text: DOCUMENT, cache: true }, { text: passage }],
      maxTokens: 64000,
      schema: BLOCKS_REPLY,
    });
  },
);

test("Given a passage of an HTML file, when the model is asked, then it's told that the blocks are HTML, a heading by its level, with no mark of Markdown", () => {
  const block = { id: 1, text: "It keeps <b>each</b> note." };
  const asked = {
    language: "ja",
    form: "html",
    model: "sonnet",
    blocks: [block],
    whole: [TITLE, block],
  };
  expect<unknown>(passageRequest(asked)).toEqual({
    model: "sonnet",
    effort: "low",
    system: passageSystemOf("html", BLOCKS_SHAPE),
    prompt: [
      {
        text: `<document>
<block id="0" heading="1">Notes</block>
<block id="1">It keeps <b>each</b> note.</block>
</document>
`,
        cache: true,
      },
      {
        text: `<blocks_to_translate>
<block id="1">It keeps <b>each</b> note.</block>
</blocks_to_translate>

Translate each block of <blocks_to_translate> into Japanese, as a part of the translation of the whole <document>. Reply with each of them, by its id, and no other.`,
      },
    ],
    maxTokens: 64000,
    schema: BLOCKS_REPLY,
  });
});

test("Given a passage that's asked for again, when the model is asked, then it may plan its reply first, and all else goes as the first time, as most of what a reply leaves out is left out for want of a plan", () => {
  const asked = { ...MARKDOWN, model: "haiku", blocks: [PICK], names: NAMES };
  expect(passageRequest({ ...asked, isAskedAgain: true })).toEqual({
    ...passageRequest(asked),
    system: systemOf("markdown", BLOCKS_SHAPE),
  });
});

const RUN = { id: 12, text: '// Answers "yes" from C:\\temp.\nrun();' };
const SOURCE = {
  language: "ja",
  form: "source",
  whole: [{ id: 0, text: "src/notes.ts" }, { id: 9, text: "// Notes" }, RUN],
};
const SOURCE_DOCUMENT = `<document>
<block id="0">src/notes.ts</block>
<block id="9">
9→// Notes
</block>
<block id="12">
12→// Answers "yes" from C:\\temp.
13→run();
</block>
</document>
`;

test("Given a passage of a code file, when the model is asked, then each line goes as the file holds it with its number, and the pieces of prose are asked for: the prose alone, as a model that copies the rest of its line breaks it; how to split it beside the reply's form in words, which the request needs where the provider takes no schema, as Haiku plans first where the task ends with it; the example with slots, as real words could slip into a translation; and each line not as JSON, whose escapes Haiku copies into the prose", () => {
  expect<unknown>(passageRequest({ ...SOURCE, model: "sonnet", blocks: [RUN] })).toEqual({
    model: "sonnet",
    effort: "low",
    system: passageSystemOf("source", PIECES_SHAPE),
    prompt: [
      { text: SOURCE_DOCUMENT, cache: true },
      {
        text: `<blocks_to_translate>
<block id="12">
12→// Answers "yes" from C:\\temp.
13→run();
</block>
</blocks_to_translate>

Translate the prose in each block of <blocks_to_translate> into Japanese, as a part of the translation of the whole <document>. Reply with each piece of their prose, by its line's number, and none of any other block.`,
      },
    ],
    maxTokens: 64000,
    schema: PIECES_REPLY,
  });
});

test.each([
  ["a Markdown file", "markdown" as const, MARKDOWN, DOCUMENT, "a thing's name in the document"],
  [
    "a code file",
    "source" as const,
    SOURCE,
    SOURCE_DOCUMENT,
    "a thing's name in the file's prose, never an identifier or a key of its code",
  ],
])(
  "Given %s, when its names are asked for, then Claude Sonnet reads the whole file and is told what to name, whichever model translates, as Haiku's names came later in the trials of 2026-12-24, with nothing marked for the cache, as the first passage goes beside it, and leave to plan, as names came out worse without",
  (_, form, asked, whole, written) => {
    expect<unknown>(namesRequest(asked)).toEqual({
      model: "sonnet",
      effort: "low",
      system: systemOf(
        form,
        `"names", a list of objects of "written", ${written}, and "name", its name in your translation.`,
      ),
      prompt: [
        {
          text: `${whole}
Give the one name in Japanese that each thing which the document names in several places takes through all of it, and the one wording of each label that opens lines in several places, such as "Note:". Give only those that a translator could render in two ways, at most 30, the most frequent first. Leave out what stays as written.`,
        },
      ],
      maxTokens: 64000,
      schema: objectOf({ names: listOf(objectOf({ written: STRING, name: STRING })) }),
    });
  },
);

test("Given a passage with no block, when the model is asked, then the passage is refused, saying what it must hold", () => {
  const asked = { ...MARKDOWN, model: "sonnet", blocks: [] };
  expect(thrown(() => passageRequest(asked))).toEqual({
    type: WrongMessage,
    message: "a passage must hold a block to translate, not []",
  });
});

const BY_SONNET = recorded.calls["model.stream, a passage of a Markdown file, by Sonnet"];
const OF_CODE = recorded.calls["model.stream, a passage of a code file, by Sonnet"];
const OF_NAMES = recorded.calls["model.stream, the names of a Markdown file"];

test("Given Sonnet's reply that holds a heading with its marks and a paragraph, when its pieces are read, then each block goes with the piece that ends it, the heading without its marks", () => {
  const partOf = passagePartsOf(BY_SONNET.asked);
  expect(BY_SONNET.chunks.map(({ text }) => partOf(text))).toEqual([
    [],
    [],
    [],
    [{ id: 0, text: "メモ" }],
    [],
    [{ id: 1, text: "メモは 1 件ずつすべて保持されます。" }],
  ]);
});

test("Given a reply to a passage of a code file, when its pieces are read, then a piece of prose goes with its line's number once it's whole", () => {
  const partOf = passagePartsOf(OF_CODE.asked);
  expect(OF_CODE.chunks.map(({ text }) => partOf(text))).toEqual([
    [],
    [],
    [],
    [],
    [{ lineNumber: 12, prose: "It keeps each note.", translation: "各メモを保持します。" }],
  ]);
});

const completedOf = (text: string) => ({ isAnswered: true as const, text });

const WRONG_BLOCKS =
  'a passage\'s translation must be a JSON object of "blocks", each an "id" and a "text"';
const WRONG_PIECES =
  'a passage\'s translation must be a JSON object of "translations", each a "lineNumber", a "prose", and a "translation"';

test.each([
  [
    "a passage of a Markdown file",
    BY_SONNET.asked,
    '{"blocks":[{"id":0},{"id":1,"text":"残します。"}]}',
    [{ id: 1, text: "残します。" }],
    `${WRONG_BLOCKS}, not left out at blocks.0.text`,
  ],
  [
    "a passage of a code file",
    OF_CODE.asked,
    '{"translations":[{"prose":"It stops.","translation":"止まります。"},{"lineNumber":12,"prose":"It keeps each note.","translation":"残します。"}]}',
    [{ lineNumber: 12, prose: "It keeps each note.", translation: "残します。" }],
    `${WRONG_PIECES}, not left out at translations.0.lineNumber`,
  ],
])(
  "Given a reply to %s with an item out of its shape, when it's read, then the others go, and the page is told what an item must hold",
  (_, asked, text, part, unreadable) => {
    expect([passagePartsOf(asked)(text), passageEnded(completedOf(text), asked)]).toEqual([
      part,
      { unreadable },
    ]);
  },
);

test.each([
  ["the whole of a reply", completedOf(BY_SONNET.result.text), {}],
  [
    "a reply that is no JSON",
    completedOf("I can't."),
    { unreadable: `${WRONG_BLOCKS}, not "I can't."` },
  ],
  [
    "no answer",
    { isAnswered: false as const, reason: "aborted" },
    { error: "spot: Claude Sonnet didn't translate the passage: aborted" },
  ],
])("Given %s, when the passage ends, then the page is told how it ended", (_, completed, told) => {
  expect(passageEnded(completed, BY_SONNET.asked)).toEqual(told);
});

test.each([
  ["Claude Sonnet's names", completedOf(OF_NAMES.result.text), { names: NAMES }],
  [
    "a reply out of the names' shape",
    completedOf('{"names":["note"]}'),
    {
      error:
        'spot: a name must be an object of the texts "written" and "name", not "note" at names.0',
    },
  ],
  [
    "no answer",
    { isAnswered: false as const, reason: "aborted" },
    { error: "spot: Claude Sonnet didn't name the file's things: aborted" },
  ],
])(
  "Given %s, when the names are read, then the page is told them, or why there are none",
  (_, completed, told) => {
    expect(namesCame(completed)).toEqual(told);
  },
);

function partsOfReply(written: string[]): unknown[] {
  const reader = passagePartsOf({ ...MARKDOWN, model: "sonnet", blocks: [TITLE, FIRST] });
  return written.flatMap(reader);
}

test("Given a reply whose texts hold braces, quotes, and backslashes, when it comes a character at a time, then each item is given whole", () => {
  const blocks = [
    { id: 0, text: 'It says "}" from C:\\' },
    { id: 1, text: "{ }" },
  ];
  expect(partsOfReply([...JSON.stringify({ blocks })])).toEqual(blocks);
});

test("Given a reply that comes in one piece, when it's read, then all its items are given at once", () => {
  const blocks = [
    { id: 0, text: "a" },
    { id: 1, text: "b" },
  ];
  expect(partsOfReply([JSON.stringify({ blocks })])).toEqual(blocks);
});

test("Given a reply with an item that holds an object, when it's read, then the item is given whole, with what is beyond its block left out", () => {
  expect(partsOfReply(['{"blocks":[{"id":0,"text":"a","more":{"at":0}}]}'])).toEqual([
    { id: 0, text: "a" },
  ]);
});

test("Given a reply with an item that is no JSON, when it's read, then no part of it goes", () => {
  expect(partsOfReply(['{"blocks":[{id}]}'])).toEqual([]);
});

const digestOf = (asked: unknown): string =>
  new Bun.CryptoHasher("sha256").update(JSON.stringify(asked)).digest("hex").slice(0, 16);

const OF_EACH_FORM = (["ja", "en"] as const).flatMap((language) =>
  (["markdown", "html", "source"] as const).map((form) => ({ language, form, whole: WHOLE })),
);

test("Given what the mod asks a model for a passage, which blocks the page sends, or what a reply must hold to be kept, when any of them changes, then WAY_OF_PASSAGES is raised with it, so that the translations that a browser kept go again", () => {
  const asked = OF_EACH_FORM.map((each) =>
    passageRequest({ ...each, model: "sonnet", blocks: [FIRST], names: NAMES }),
  );
  expect({ way: WAY_OF_PASSAGES, asked: digestOf(asked) }).toEqual({
    way: 10,
    asked: "dcaf79aa6ab583e8",
  });
});

test("Given what the mod asks a model for a file's names, when it changes, then WAY_OF_NAMES is raised with it, so that the names that a browser kept go again", () => {
  const asked = OF_EACH_FORM.map(namesRequest);
  expect({ way: WAY_OF_NAMES, asked: digestOf(asked) }).toEqual({
    way: 5,
    asked: "e48c44a803c4070c",
  });
});
