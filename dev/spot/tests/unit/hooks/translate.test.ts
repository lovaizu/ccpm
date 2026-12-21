import { expect, test } from "bun:test";
import { translatedOf, translateRequest } from "../../../../../plugins/spot/hooks/translate";
import * as v from "valibot";
import { resultOf } from "./engine";
import { WrongMessage } from "../../../../../plugins/spot/server/message";
import { thrown } from "../thrown";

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
    `Reply with the block's translation into ${language} alone, as Markdown, with no word of your own.`,
    "Keep these as written: code between backticks, math between dollar signs, URLs, the targets of links and images, HTML tags, and footnote marks such as [^1].",
    "Keep each mark of Markdown, such as the ** around bold words, around the words that it marks in your translation.",
    "Translate the text of each link and the alt text of each image.",
  ].join(" ");
}

function textSystemFor(language: string): string {
  return [
    `You translate one paragraph of a plain-text file for a reader of ${language}.`,
    `Reply with the paragraph's translation into ${language} alone, as plain text, with no word of your own.`,
    "The reader sees each character as you write it, so add no mark of Markdown, such as backticks, asterisks, or a # at the start of a line.",
    "Keep these as written: names of files and commands, code, numbers and signs such as 2*3*4 or <TAB>, and URLs.",
    "Give your translation as many lines as the paragraph has, breaking it where the paragraph breaks, so that each line holds what its line of the paragraph says.",
  ].join(" ");
}

function sourceSystemFor(language: string): string {
  return [
    `You translate the prose in a run of lines of a file for a reader of ${language}.`,
    `Reply with the run alone, its prose in ${language}, with no word of your own and no mark around it, such as a fence of backticks.`,
    "Prose is what a person reads as sentences, such as a comment, a paragraph, or a string that tells a reader something.",
    `Keep the prose that is in ${language} already as written.`,
    "Keep everything else as written, character for character: code, keys, identifiers, tags, names of files and commands, URLs, numbers, and each value that a program reads, such as a setting's.",
    "Keep each quote and escape that a string of the file needs, so that the file still reads in its language.",
    "Give your reply as many lines as the run has, each line holding what its line of the run says and starting with the same spaces.",
  ].join(" ");
}

const MARKDOWN = { text: "読めます。", language: "en", form: "markdown" };

const SOURCE = { text: '  "note": "読めます。"', language: "en", form: "source" };

test("Given a block of a Markdown file in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put it into Japanese as Markdown, the block being the message", () => {
  expect(translateRequest({ text: "Run `tidy`.", language: "ja", form: "markdown" })).toEqual({
    model: "haiku",
    system: markdownSystemFor("Japanese"),
    prompt: "Run `tidy`.",
    maxTokens: 4096,
  });
});

test("Given a block of a Markdown file in Japanese for a page in English, when Haiku's request is made, then Haiku is told to put it into English as Markdown", () => {
  expect(translateRequest({ text: "読めます。", language: "en", form: "markdown" })).toEqual({
    model: "haiku",
    system: markdownSystemFor("English"),
    prompt: "読めます。",
    maxTokens: 4096,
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
  });
});

test("Given a paragraph of a plain-text file in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put it into Japanese as plain text", () => {
  expect(translateRequest({ text: "Open it.", language: "ja", form: "text" })).toEqual({
    model: "haiku",
    system: textSystemFor("Japanese"),
    prompt: "Open it.",
    maxTokens: 4096,
  });
});

test("Given a run of a JSON file's source in Japanese for a page in English, when Haiku's request is made, then Haiku is told to put its prose into English and keep the rest and each line as written, the run being the message, its spaces kept", () => {
  expect(translateRequest(SOURCE)).toEqual({
    model: "haiku",
    system: sourceSystemFor("English"),
    prompt: '  "note": "読めます。"',
    maxTokens: 4096,
  });
});

test("Given a run of a code file's source in English for a page in Japanese, when Haiku's request is made, then Haiku is told to put its prose into Japanese", () => {
  expect(
    translateRequest({ text: "// Runs once.\nrun();", language: "ja", form: "source" }),
  ).toEqual({
    model: "haiku",
    system: sourceSystemFor("Japanese"),
    prompt: "// Runs once.\nrun();",
    maxTokens: 4096,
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

test("Given Haiku's translation, when the page's result is read, then it is the translation", () => {
  expect(translatedOf(completedOf("model.complete, Japanese into English"), MARKDOWN)).toEqual({
    text: "This file can be read in the page's language as soon as it is **opened**.",
  });
});

test("Given a translation with spaces at either end, when the page's result is read, then the spaces are left off", () => {
  const completed = v.parse(Answered, resultOf("model.complete, Japanese into English"));
  expect(translatedOf({ isAnswered: true, text: `\n ${completed.text} \n` }, MARKDOWN)).toEqual({
    text: "This file can be read in the page's language as soon as it is **opened**.",
  });
});

test("Given a completion cut short, when the page's result is read, then it is a refusal that names the reason", () => {
  expect(translatedOf(completedOf("model.complete, cut short"), SOURCE)).toEqual({
    error: "spot: Haiku didn't translate the block: aborted",
  });
});

// TODO(rn@ccpm): task 003 builds what this case reaches, removes test.failing, and replays a
// recording of Haiku's answer to a run of a file's source, which no record holds yet, in place of
// the answer to a Markdown block that the case puts spaces and line ends around.
test.failing(
  "Given Haiku's translation of a run of a file's source, with a blank line before it and a line end after it, when the page's result is read, then it is the run as Haiku wrote it, the spaces that start it kept",
  () => {
    const completed = v.parse(Answered, resultOf("model.complete, Japanese into English"));
    expect(translatedOf({ isAnswered: true, text: `\n  ${completed.text}\n` }, SOURCE)).toEqual({
      text: "  This file can be read in the page's language as soon as it is **opened**.",
    });
  },
);
