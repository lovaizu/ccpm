import { expect, test } from "bun:test";
import { translatedOf, translateRequest } from "../../../../../plugins/spot/hooks/translate";
import { resultOf } from "./engine";
import { thrown } from "../thrown";

// What Haiku is told of every block, by the language that the page shows.
function systemFor(language: string): string {
  return [
    `You translate one block of a Markdown document for a reader of ${language}.`,
    `Reply with the block's translation into ${language} alone, as Markdown, with no word of your own.`,
    "Keep these as written: code between backticks, math between dollar signs, URLs, the targets of links and images, HTML tags, and footnote marks such as [^1].",
    "Keep each mark of Markdown, such as the ** around bold words, around the words that it marks in your translation.",
    "Translate the text of each link and the alt text of each image.",
  ].join(" ");
}

test("Given a block of English for a page in Japanese, when Haiku's request is made, then Haiku is told to put it into Japanese, the block being the message", () => {
  expect(translateRequest({ text: "Run `tidy`.", language: "ja" })).toEqual({
    model: "haiku",
    system: systemFor("Japanese"),
    prompt: "Run `tidy`.",
    maxTokens: 4096,
  });
});

test("Given a block of Japanese for a page in English, when Haiku's request is made, then Haiku is told to put it into English", () => {
  expect(translateRequest({ text: "読めます。", language: "en" })).toEqual({
    model: "haiku",
    system: systemFor("English"),
    prompt: "読めます。",
    maxTokens: 4096,
  });
});

test("Given a block of spaces alone, when Haiku's request is made, then it fails, saying that the text must be the block to translate", () => {
  expect(thrown(() => translateRequest({ text: " \n", language: "ja" }))).toEqual({
    type: Error,
    message: 'a translation\'s "text" must be the block of Markdown to translate',
  });
});

test("Given no text, when Haiku's request is made, then it fails, saying that the text must be the block to translate", () => {
  expect(thrown(() => translateRequest({ language: "ja" }))).toEqual({
    type: Error,
    message: 'a translation\'s "text" must be the block of Markdown to translate',
  });
});

test("Given a language that the page doesn't show, when Haiku's request is made, then it fails, saying that the language must be en or ja", () => {
  expect(thrown(() => translateRequest({ text: "Run it.", language: "fr" }))).toEqual({
    type: Error,
    message: 'a translation\'s "language" must be "en" or "ja"',
  });
});

test("Given Haiku's translation, when the page's result is read, then it is the translation", () => {
  expect(translatedOf(resultOf("model.complete, Japanese into English"))).toEqual({
    text: "This file can be read in the page's language as soon as it is **opened**.",
  });
});

test("Given a translation with spaces at either end, when the page's result is read, then the spaces are left off", () => {
  const completed = resultOf("model.complete, Japanese into English");
  expect(translatedOf({ ...completed, text: `\n ${completed.text} \n` })).toEqual({
    text: "This file can be read in the page's language as soon as it is **opened**.",
  });
});

test("Given a completion cut short, when the page's result is read, then it is a refusal that names the reason", () => {
  expect(translatedOf(resultOf("model.complete, cut short"))).toEqual({
    error: "spot: Haiku didn't translate the block: aborted",
  });
});
