import { expect, test } from "bun:test";
import { translatedOf, translateRequest } from "../../../../../plugins/spot/hooks/translate";
import * as v from "valibot";
import { resultOf } from "./engine";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import { thrown } from "../thrown";
import recorded from "./recorded/claude-code-2.1.353.json";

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
    "Keep these as written: code between backticks, math between dollar signs, URLs, the targets of links and images, HTML tags, and footnote marks such as [^1].",
    "Keep each mark of Markdown, such as the ** around bold words, around the words that it marks in your translation.",
    "Translate the text of each link and the alt text of each image.",
  ].join(" ");
}

function textSystemFor(language: string): string {
  return [
    `You translate one paragraph of a plain-text file for a reader of ${language}.`,
    `Reply with a JSON object whose "text" is the paragraph's translation into ${language} alone, as plain text, with no word of your own.`,
    "The reader sees each character as you write it, so add no mark of Markdown, such as backticks, asterisks, or a # at the start of a line.",
    "Keep these as written: names of files and commands, code, numbers and signs such as 2*3*4 or <TAB>, and URLs.",
    "Give your translation as many lines as the paragraph has, breaking it where the paragraph breaks, so that each line holds what its line of the paragraph says.",
  ].join(" ");
}

function sourceSystemFor(language: string): string {
  return [
    `You translate the prose in a run of lines of a file for a reader of ${language}.`,
    'The message is a JSON object whose "lines" holds each line of the run, as its "lineNumber" and its "text", the whole line as the file holds it.',
    `Reply with a JSON object whose "translations" holds each piece of prose that you translated into ${language}, as the "lineNumber" of its line, its "prose" as the line holds it, and its "translation", with no word of your own.`,
    'Each "translation" takes the place of its "prose" in that line, and the rest of the line stays as the file holds it.',
    "Prose is what a person reads as sentences, such as a comment, a paragraph, or a string that tells a reader something.",
    'Give as "prose" the prose alone, such as what stands inside the quotes of a string or after the mark of a comment, never the quotes, the mark, or a key, a comma, or code beside it, and copy it character for character, each escape in it too.',
    "Where a line holds several pieces of prose, give each on its own, in the order that the line holds them, even where two are the same.",
    "Where a sentence runs over several lines, give the prose of each line on its own, its translation saying what that line says.",
    `Leave out what is no prose, such as code, keys, identifiers, tags, and each value that a program reads, such as a setting's, and leave out the prose that is in ${language} already. Where that leaves nothing, reply with an empty "translations".`,
    'In a "translation", keep names of files and commands, code, URLs, and numbers as written, put no line break, and escape each character that the string around it needs escaped, such as a quote, so that the file still reads in its language.',
    `For example, where <prose> and <other prose> stand for the prose of a line and <prose in ${language}> and <other prose in ${language}> for your translations of them, the message`,
    String.raw`{"lines":[{"lineNumber":1,"text":"  \"note\": \"<prose>\","},{"lineNumber":2,"text":"  \"port\": 8080,"},{"lineNumber":3,"text":"say(\"<prose>\"); // <other prose>"}]}`,
    "takes the reply",
    `{"translations":[{"lineNumber":1,"prose":"<prose>","translation":"<prose in ${language}>"},{"lineNumber":3,"prose":"<prose>","translation":"<prose in ${language}>"},{"lineNumber":3,"prose":"<other prose>","translation":"<other prose in ${language}>"}]}`,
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

test("Given a block of a Markdown file in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put it into Japanese as Markdown, the block being the message", () => {
  expect(translateRequest({ text: "Run `tidy`.", language: "ja", form: "markdown" })).toEqual({
    model: "haiku",
    system: markdownSystemFor("Japanese"),
    prompt: "Run `tidy`.",
    maxTokens: 8192,
    schema: TEXT_REPLY,
  });
});

test("Given a block of a Markdown file in Japanese for a page in English, when Haiku's request is made, then Haiku is told to put it into English as Markdown", () => {
  expect(translateRequest({ text: "読めます。", language: "en", form: "markdown" })).toEqual({
    model: "haiku",
    system: markdownSystemFor("English"),
    prompt: "読めます。",
    maxTokens: 8192,
    schema: TEXT_REPLY,
  });
});

test("Given a paragraph of a plain-text file in Japanese for a page in English, when Haiku's request is made, then Haiku is told to put it into English as plain text with its line breaks kept, the paragraph being the message", () => {
  expect(
    translateRequest({ text: "my_config_file.txt を\n開きます。", language: "en", form: "text" }),
  ).toEqual({
    model: "haiku",
    system: textSystemFor("English"),
    prompt: "my_config_file.txt を\n開きます。",
    maxTokens: 8192,
    schema: TEXT_REPLY,
  });
});

test("Given a paragraph of a plain-text file in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put it into Japanese as plain text", () => {
  expect(translateRequest({ text: "Open it.", language: "ja", form: "text" })).toEqual({
    model: "haiku",
    system: textSystemFor("Japanese"),
    prompt: "Open it.",
    maxTokens: 8192,
    schema: TEXT_REPLY,
  });
});

test("Given a run of a JSON file's source in Japanese for a page in English, when Haiku's request is made, then Haiku is told to give only the prose that it put into English, the run being the message, its line with its number and its spaces", () => {
  expect(translateRequest(SOURCE)).toEqual({
    model: "haiku",
    system: sourceSystemFor("English"),
    prompt: '{"lines":[{"lineNumber":1,"text":"  \\"note\\": \\"読めます。\\""}]}',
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
    prompt: '{"lines":[{"lineNumber":1,"text":"// Runs once."},{"lineNumber":2,"text":"run();"}]}',
    maxTokens: 8192,
    schema: TRANSLATIONS_REPLY,
  });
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

test("Given a form that the page doesn't show a block in, when Haiku's request is made, then it fails, saying that the form must be markdown, text, or source", () => {
  expect(thrown(() => translateRequest({ text: "Run it.", language: "ja", form: "html" }))).toEqual(
    {
      type: WrongMessage,
      message: 'a translation\'s "form" must be "markdown", "text", or "source", not "html"',
    },
  );
});

test("Given no form, when Haiku's request is made, then it fails, saying that the form must be markdown, text, or source", () => {
  expect(thrown(() => translateRequest({ text: "Run it.", language: "ja" }))).toEqual({
    type: WrongMessage,
    message: 'a translation\'s "form" must be "markdown", "text", or "source", not left out',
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

const RUN_INTO_JAPANESE =
  recorded.calls["model.complete, a run of JSON in English into Japanese"].result;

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

// No reply of this shape is recorded from Haiku, so the cases write it by hand.
test("Given a translation of a run's prose in the shape of the schema, when the page's result is read, then it is each piece of prose with its line's number and its translation, as they came", () => {
  const translations = [
    { lineNumber: 3, prose: "Module opening", translation: "モジュールの冒頭" },
    { lineNumber: 5, prose: " Runs once.", translation: " 一度だけ動きます。" },
  ];
  expect(translatedOf(structured({ translations }), SOURCE)).toEqual({ translations });
});

test("Given a reply to a run with no prose to translate, when the page's result is read, then it is no translation", () => {
  expect(translatedOf(structured({ translations: [] }), SOURCE)).toEqual({ translations: [] });
});

const TRANSLATIONS_SHAPE = `spot: Haiku's translation must be a JSON object whose "translations" holds each piece of prose that it translated, as the "lineNumber" of its line, its "prose", and its "translation"`;

test("Given Haiku's recorded reply to a run as the run's text, as a reply that the schema didn't hold, when the page's result is read, then it is a refusal that names the shape and shows the reply", () => {
  expect(translatedOf(v.parse(Completed, RUN_INTO_JAPANESE), SOURCE)).toEqual({
    error: `${TRANSLATIONS_SHAPE}, not ${JSON.stringify(RUN_INTO_JAPANESE.text).slice(0, 100)}…`,
  });
});

test("Given a reply to a run as a JSON object with its text in place of its translations, when the page's result is read, then it is a refusal that names the shape", () => {
  expect(translatedOf(structured({ text: RUN_INTO_JAPANESE.text }), SOURCE)).toEqual({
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
