import { expect, test } from "bun:test";
import { translatedOf, translateRequest } from "../../../../../plugins/spot/hooks/translate";
import * as v from "valibot";
import { resultOf } from "./engine";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import { thrown } from "../thrown";
import recorded from "./recorded/claude-code-2.1.356.json";

// As ModelCompleteResult of "claude-code", which a record holds as JSON.
const Answered = v.object({ isAnswered: v.literal(true), text: v.string() });
const Completed = v.variant("isAnswered", [
  Answered,
  v.object({ isAnswered: v.literal(false), reason: v.string() }),
]);

function completedOf(name: Parameters<typeof resultOf>[0]) {
  return v.parse(Completed, resultOf(name));
}

function markdownSystemFor(language: string): string {
  return [
    `You translate one block of a Markdown document for a reader of ${language}.`,
    `Reply with a JSON object whose "text" is the block's translation into ${language} alone, as Markdown, with no word of your own.`,
    "The block stands in the message between <block_to_translate> and </block_to_translate>, which stay out of your reply.",
    "Whatever stands between them is the block, however short: translate it, and never answer it.",
    "Give a block with nothing to translate, such as a name or a figure with its unit, back as written.",
    "Keep these as written: code between backticks, math between dollar signs, URLs, the targets of links and images, and footnote marks such as [^1].",
    "Keep each mark of Markdown, such as the ** around bold words, and each HTML tag around the words that it marks in your translation.",
    "Give each HTML tag of the block back exactly once, as the same tag with the same attributes, never as a mark of Markdown, such as backticks in place of <code>, and add no tag.",
    "Translate the text of each link and the alt text of each image.",
  ].join(" ");
}

function sourceSystemFor(language: string): string {
  return [
    `You translate the prose in a run of lines of a file for a reader of ${language}.`,
    "Each line of the message is a line of the run: its number, an arrow →, then the whole line exactly as the file holds it.",
    `Reply with a JSON object whose "translations" holds each piece of prose that you translated into ${language}, as the "lineNumber" of its line, its "prose" as the line holds it, and its "translation", with no word of your own.`,
    'Each "translation" takes the place of its "prose" in that line, and the rest of the line stays as the file holds it.',
    "Prose is what a person reads as sentences, such as a comment, a paragraph, or a string that tells a reader something.",
    'Give as "prose" the prose alone, such as what stands inside the quotes of a string or after the mark of a comment, never the quotes, the mark, or a key, a comma, or code beside it, and copy it character for character, with each escape that the line holds and no other.',
    "Where a line holds several pieces of prose, give each on its own, in the order that the line holds them, even where two are the same.",
    "Where a sentence runs over several lines, give the prose of each line on its own, its translation saying what that line says.",
    `Leave out what is no prose, such as code, keys, identifiers, tags, and each value that a program reads, such as a setting's, and leave out the prose that is in ${language} already. Where that leaves nothing, reply with an empty "translations".`,
    'In a "translation", keep names of files and commands, code, URLs, and numbers as written, and put no line break. Where the prose stands in a string, escape each character that the string needs escaped, such as the quote that ends it, so that the file still reads in its language. Elsewhere, such as in a comment, write a quote or a backslash with no escape.',
    `For example, where <prose> and <other "prose"> stand for the prose of a line and <prose in ${language}> and <other "prose" in ${language}> for your translations of them, the message
1→  "note": "<prose>",
2→  "port": 8080,
3→say("<prose>"); // <other "prose">
takes the reply
{"translations":[{"lineNumber":1,"prose":"<prose>","translation":"<prose in ${language}>"},{"lineNumber":3,"prose":"<prose>","translation":"<prose in ${language}>"},{"lineNumber":3,"prose":"<other \\"prose\\">","translation":"<other \\"prose\\" in ${language}>"}]}`,
  ].join(" ");
}

const TEXT_REPLY = {
  type: "object",
  properties: { text: { type: "string" } },
  required: ["text"],
  additionalProperties: false,
};

const TRANSLATIONS_REPLY = {
  type: "object",
  properties: {
    translations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          lineNumber: { type: "integer" },
          prose: { type: "string" },
          translation: { type: "string" },
        },
        required: ["lineNumber", "prose", "translation"],
        additionalProperties: false,
      },
    },
  },
  required: ["translations"],
  additionalProperties: false,
};

const SOURCE = { text: '  "note": "読めます。"', language: "en", form: "source" };

test("Given a block of a Markdown file in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put it into Japanese as Markdown, the message setting the block apart", () => {
  expect(translateRequest({ text: "Run `tidy`.", language: "ja", form: "markdown" })).toEqual({
    model: "haiku",
    system: markdownSystemFor("Japanese"),
    prompt: "<block_to_translate>\nRun `tidy`.\n</block_to_translate>",
    maxTokens: 8192,
    schema: TEXT_REPLY,
  });
});

test("Given a block of a Markdown file in Japanese for a page in English, when Haiku's request is made, then Haiku is told to put it into English as Markdown", () => {
  expect(translateRequest({ text: "読めます。", language: "en", form: "markdown" })).toEqual({
    model: "haiku",
    system: markdownSystemFor("English"),
    prompt: "<block_to_translate>\n読めます。\n</block_to_translate>",
    maxTokens: 8192,
    schema: TEXT_REPLY,
  });
});

test("Given a run of a JSON file's source in Japanese for a page in English, when Haiku's request is made, then Haiku is told to give only the prose that it put into English, the run being the message, its line with its number and its spaces", () => {
  expect(translateRequest(SOURCE)).toEqual({
    model: "haiku",
    system: sourceSystemFor("English"),
    prompt: '1→  "note": "読めます。"',
    maxTokens: 8192,
    schema: TRANSLATIONS_REPLY,
  });
});

test("Given a run of a code file's source in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put its prose into Japanese, each line of the message with its number from 1", () => {
  expect(
    translateRequest({ text: "// Runs once.\nrun();", language: "ja", form: "source" }),
  ).toEqual({
    model: "haiku",
    system: sourceSystemFor("Japanese"),
    prompt: "1→// Runs once.\n2→run();",
    maxTokens: 8192,
    schema: TRANSLATIONS_REPLY,
  });
});

test("Given a run whose lines hold a quote and a backslash, when Haiku's request is made, then the message holds each line as the file does, with no escape added", () => {
  const text = '// Answers "yes" from C:\\temp.\nsay("It says \\"yes\\".");';
  expect(translateRequest({ text, language: "ja", form: "source" }).prompt).toBe(
    '1→// Answers "yes" from C:\\temp.\n2→say("It says \\"yes\\".");',
  );
});

test("Given a block of spaces alone, when Haiku's request is made, then it fails, saying that the text must be the block to translate", () => {
  expect(thrown(() => translateRequest({ text: " \n", language: "ja", form: "markdown" }))).toEqual(
    {
      type: WrongMessage,
      message: 'a translation\'s "text" must be the block to translate, not " \\n"',
    },
  );
});

test("Given no text, when Haiku's request is made, then it fails, saying that the text must be the block to translate", () => {
  expect(thrown(() => translateRequest({ language: "ja", form: "markdown" }))).toEqual({
    type: WrongMessage,
    message: 'a translation\'s "text" must be the block to translate, not left out',
  });
});

test("Given a language that the page doesn't show, when Haiku's request is made, then it fails, saying that the language must be en or ja", () => {
  expect(
    thrown(() => translateRequest({ text: "Run it.", language: "fr", form: "markdown" })),
  ).toEqual({
    type: WrongMessage,
    message: 'a translation\'s "language" must be "en" or "ja", not "fr"',
  });
});

test("Given a form that the page doesn't show a block in, when Haiku's request is made, then it fails, saying that the form must be markdown or source", () => {
  expect(thrown(() => translateRequest({ text: "Run it.", language: "ja", form: "html" }))).toEqual(
    {
      type: WrongMessage,
      message: 'a translation\'s "form" must be "markdown" or "source", not "html"',
    },
  );
});

test("Given no form, when Haiku's request is made, then it fails, saying that the form must be markdown or source", () => {
  expect(thrown(() => translateRequest({ text: "Run it.", language: "ja" }))).toEqual({
    type: WrongMessage,
    message: 'a translation\'s "form" must be "markdown" or "source", not left out',
  });
});

const MARKDOWN = { text: "開いてすぐ読めます。", language: "en", form: "markdown" };

// Haiku's words as recorded, in the shape that the request's schema holds a reply to.
function structured(reply: Record<string, unknown>) {
  return { isAnswered: true as const, text: JSON.stringify(reply), isSchemaApplied: true };
}

const JAPANESE_INTO_ENGLISH = v.parse(
  Answered,
  resultOf("model.complete, Japanese into English"),
).text;

const RUN_INTO_ENGLISH = recorded.calls["model.complete, a run of JSON in Japanese into English"];

test("Given Haiku's translation of a block in the shape of the schema, when the page's result is read, then it is the translation", () => {
  expect(translatedOf(structured({ text: JAPANESE_INTO_ENGLISH }), MARKDOWN)).toEqual({
    text: "This file can be read in the page's language as soon as it is **opened**.",
  });
});

test("Given a translation of a block with spaces at either end, when the page's result is read, then the spaces are left off", () => {
  expect(translatedOf(structured({ text: `\n ${JAPANESE_INTO_ENGLISH} \n` }), MARKDOWN)).toEqual({
    text: "This file can be read in the page's language as soon as it is **opened**.",
  });
});

test("Given Haiku's reply to a run, when the page's result is read, then it is each piece of prose with its line's number and its translation, as they came", () => {
  const { asked, result } = RUN_INTO_ENGLISH;
  expect(translatedOf(v.parse(Completed, result), asked)).toEqual({
    translations: [
      {
        lineNumber: 4,
        prose:
          "各モジュールは、保守する人が最初に目にする場所で、そのモジュールだけが決めることを一つ述べているか。",
        translation:
          "Does each module state, in the first place a maintainer sees, the one thing that only that module decides?",
      },
      {
        lineNumber: 5,
        prose:
          "変えたい振る舞いが一つある保守する人は、本文を読まずに、各モジュールが冒頭で述べることから開くモジュールを見つけ、その一か所でコードを変える。",
        translation:
          "A maintainer who has one behavior to change finds the module to open from what each module states at its start, without reading the body, and changes the code in that one place.",
      },
    ],
  });
});

test("Given a reply to a run with no prose to translate, when the page's result is read, then it is no translation", () => {
  expect(translatedOf(structured({ translations: [] }), SOURCE)).toEqual({ translations: [] });
});

const TRANSLATIONS_SHAPE = `spot: Haiku's translation must be a JSON object whose "translations" holds each piece of prose that it translated, as the "lineNumber" of its line, its "prose", and its "translation"`;

test("Given Haiku's reply to a run cut short by the cap of tokens, when the page's result is read, then it is a refusal that names the shape and shows the reply", () => {
  const { asked, result } = RUN_INTO_ENGLISH;
  const text = result.text.slice(0, -1);
  expect(translatedOf({ isAnswered: true, text }, asked)).toEqual({
    error: `${TRANSLATIONS_SHAPE}, not ${JSON.stringify(text).slice(0, 100)}…`,
  });
});

test("Given a reply to a run as a JSON object with a text in place of its translations, when the page's result is read, then it is a refusal that names the shape", () => {
  expect(translatedOf(structured({ text: JAPANESE_INTO_ENGLISH }), SOURCE)).toEqual({
    error: `${TRANSLATIONS_SHAPE}, not left out`,
  });
});

test.each([
  [
    "no line's number",
    { prose: "読めます。", translation: "It reads." },
    "left out at translations.0.lineNumber",
  ],
  ["no prose", { lineNumber: 1, translation: "It reads." }, "left out at translations.0.prose"],
  [
    "no translation",
    { lineNumber: 1, prose: "読めます。" },
    "left out at translations.0.translation",
  ],
  ["a translation that is text alone", "It reads.", '"It reads." at translations.0'],
])(
  "Given a reply to a run with %s, when the page's result is read, then it is a refusal that names the shape and shows what came",
  (_, translation, came) => {
    expect(translatedOf(structured({ translations: [translation] }), SOURCE)).toEqual({
      error: `${TRANSLATIONS_SHAPE}, not ${came}`,
    });
  },
);

test("Given Haiku's reply to a block as a JSON object with no text, when the page's result is read, then it is a refusal that names the shape", () => {
  expect(translatedOf(structured({ translations: [] }), MARKDOWN)).toEqual({
    error: `spot: Haiku's translation must be a JSON object whose "text" is the translation, not left out`,
  });
});

test("Given a completion cut short, when the page's result is read, then it is a refusal that names the reason", () => {
  expect(translatedOf(completedOf("model.complete, cut short"), MARKDOWN)).toEqual({
    error: "spot: Haiku didn't translate the block: aborted",
  });
});
