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
    'The message is a JSON object whose "lines" holds each line of the run, as its "number" and its "line", the whole line as the file holds it.',
    `Reply with a JSON object whose "lines" holds only the lines whose prose you translated into ${language}, each as the "number" it has in the message and its "line", with no word of your own.`,
    `Each "line" of your reply takes the place of that line in the file, so give the whole line, from its first character to its last, with only its prose changed into ${language}, never the translated prose alone.`,
    "Prose is what a person reads as sentences, such as a comment, a paragraph, or a string that tells a reader something.",
    `Leave out each line that holds no prose, and each line whose prose is in ${language} already. Where that leaves no line, reply with an empty "lines".`,
    "In a line that you translate, keep everything but its prose as written, character for character: code, keys, identifiers, tags, names of files and commands, URLs, numbers, and each value that a program reads, such as a setting's.",
    "Keep each quote, comma, comment mark, and escape of the line, so that the file still reads in its language.",
    "Give each line once, with no line break in it, holding what that line of the run says, even where a sentence runs over several lines.",
    `For example, where <prose> stands for the prose of a line and <prose in ${language}> for your translation of it, the message`,
    String.raw`{"lines":[{"number":1,"line":"  \"note\": \"<prose>\","},{"number":2,"line":"  \"port\": 8080,"},{"number":3,"line":"run(limit); // <prose>"}]}`,
    "takes the reply",
    String.raw`{"lines":[{"number":1,"line":"  \"note\": \"<prose in ${language}>\","},{"number":3,"line":"run(limit); // <prose in ${language}>"}]}`,
  ].join(" ");
}

const TEXT_REPLY = {
  type: "object",
  properties: { text: { type: "string" } },
  required: ["text"],
  additionalProperties: false,
};

const LINES_REPLY = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        properties: { number: { type: "integer" }, line: { type: "string" } },
        required: ["number", "line"],
        additionalProperties: false,
      },
    },
  },
  required: ["lines"],
  additionalProperties: false,
};

const SOURCE = { text: '  "note": "読めます。"', language: "en", form: "source" };

test("Given a block of a Markdown file in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put it into Japanese as Markdown, the block being the message", () => {
  expect(translateRequest({ text: "Run `tidy`.", language: "ja", form: "markdown" })).toEqual({
    model: "haiku",
    system: markdownSystemFor("Japanese"),
    prompt: "Run `tidy`.",
    maxTokens: 4096,
    schema: TEXT_REPLY,
  });
});

test("Given a block of a Markdown file in Japanese for a page in English, when Haiku's request is made, then Haiku is told to put it into English as Markdown", () => {
  expect(translateRequest({ text: "読めます。", language: "en", form: "markdown" })).toEqual({
    model: "haiku",
    system: markdownSystemFor("English"),
    prompt: "読めます。",
    maxTokens: 4096,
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
    maxTokens: 4096,
    schema: TEXT_REPLY,
  });
});

test("Given a paragraph of a plain-text file in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put it into Japanese as plain text", () => {
  expect(translateRequest({ text: "Open it.", language: "ja", form: "text" })).toEqual({
    model: "haiku",
    system: textSystemFor("Japanese"),
    prompt: "Open it.",
    maxTokens: 4096,
    schema: TEXT_REPLY,
  });
});

test("Given a run of a JSON file's source in Japanese for a page in English, when Haiku's request is made, then Haiku is told to give only the lines whose prose it put into English, the run being the message, its line with its number and its spaces", () => {
  expect(translateRequest(SOURCE)).toEqual({
    model: "haiku",
    system: sourceSystemFor("English"),
    prompt: '{"lines":[{"number":1,"line":"  \\"note\\": \\"読めます。\\""}]}',
    maxTokens: 4096,
    schema: LINES_REPLY,
  });
});

test("Given a run of a code file's source in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put its prose into Japanese, each line of the message with its number from 1", () => {
  expect(
    translateRequest({ text: "// Runs once.\nrun();", language: "ja", form: "source" }),
  ).toEqual({
    model: "haiku",
    system: sourceSystemFor("Japanese"),
    prompt: '{"lines":[{"number":1,"line":"// Runs once."},{"number":2,"line":"run();"}]}',
    maxTokens: 4096,
    schema: LINES_REPLY,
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

test("Given Haiku's translation of some lines of a run in the shape of the schema, when the page's result is read, then it is those lines with their numbers as Haiku gave them, their spaces kept", () => {
  const lines = [
    { number: 3, line: '      "about": "モジュールの冒頭",' },
    { number: 5, line: '      "why": "保守担当者が見つけます。",' },
  ];
  expect(translatedOf(structured({ lines }), SOURCE)).toEqual({ lines });
});

test("Given Haiku's reply to a run with no prose to translate, when the page's result is read, then it is no line", () => {
  expect(translatedOf(structured({ lines: [] }), SOURCE)).toEqual({ lines: [] });
});

test("Given Haiku's reply to a run as the run's text, as a reply that the schema didn't hold, when the page's result is read, then it is a refusal that names the shape and shows the reply", () => {
  expect(translatedOf(v.parse(Completed, RUN_INTO_JAPANESE), SOURCE)).toEqual({
    error: `spot: Haiku's translation must be a JSON object whose "lines" holds each line that it translated, as its "number" and its whole "line" with no line break, not ${JSON.stringify(RUN_INTO_JAPANESE.text).slice(0, 100)}…`,
  });
});

test("Given Haiku's reply to a run as a JSON object with its text in place of its lines, when the page's result is read, then it is a refusal that names the shape", () => {
  expect(translatedOf(structured({ text: RUN_INTO_JAPANESE.text }), SOURCE)).toEqual({
    error: `spot: Haiku's translation must be a JSON object whose "lines" holds each line that it translated, as its "number" and its whole "line" with no line break, not left out`,
  });
});

test.each([
  ["a line that breaks in two", { number: 1, line: "It\nreads." }, '"It\\nreads." at lines.0.line'],
  ["no number", { line: "It reads." }, "left out at lines.0.number"],
  ["a line that is text alone", "It reads.", '"It reads." at lines.0'],
])(
  "Given Haiku's reply to a run with %s, when the page's result is read, then it is a refusal that names the shape and shows what came",
  (_, line, came) => {
    expect(translatedOf(structured({ lines: [line] }), SOURCE)).toEqual({
      error: `spot: Haiku's translation must be a JSON object whose "lines" holds each line that it translated, as its "number" and its whole "line" with no line break, not ${came}`,
    });
  },
);

test("Given Haiku's reply to a block as a JSON object with no text, when the page's result is read, then it is a refusal that names the shape", () => {
  expect(translatedOf(structured({ lines: ["It reads."] }), MARKDOWN)).toEqual({
    error: `spot: Haiku's translation must be a JSON object whose "text" is the translation, not left out`,
  });
});

test("Given a completion cut short, when the page's result is read, then it is a refusal that names the reason", () => {
  expect(translatedOf(completedOf("model.complete, cut short"), MARKDOWN)).toEqual({
    error: "spot: Haiku didn't translate the block: aborted",
  });
});
