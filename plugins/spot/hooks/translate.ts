// What Haiku is asked to put a block of a file's prose into the page's language, and which of its
// replies goes back to the page. Its types write out the engine's own, ModelCompleteRequest and
// ModelCompleteResult of "claude-code", as commands.ts, which spot's E2E tests and video read,
// imports this module, and their type checks have none of Claude Code's declarations.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed, shown, WrongMessage } from "../server/message";

export type Completion = {
  model: string;
  system: string;
  prompt: string;
  maxTokens: number;
  schema: Record<string, unknown>;
};

export type Completed = { isAnswered: true; text: string } | { isAnswered: false; reason: string };

// As the page's i18n/language.ts's LanguageName names them.
const LANGUAGES = { en: "English", ja: "Japanese" } as const;

// A long run's reply holds its prose beside the translation, which the default cap of 1024 cuts.
const MAX_TOKENS = 8192;

// What Haiku is told of a block of a Markdown document, which the page renders from the Markdown
// that Haiku gives back.
function markdownSystemOf(language: string): string {
  return [
    `You translate one block of a Markdown document for a reader of ${language}.`,
    `Reply with a JSON object whose "text" is the block's translation into ${language} alone, as Markdown, with no word of your own.`,
    "Keep these as written: code between backticks, math between dollar signs, URLs, the targets of links and images, HTML tags, and footnote marks such as [^1].",
    "Keep each mark of Markdown, such as the ** around bold words, around the words that it marks in your translation.",
    "Translate the text of each link and the alt text of each image.",
  ].join(" ");
}

// What Haiku is told of a paragraph of a plain-text file, which the page shows character for
// character, its line breaks kept.
function textSystemOf(language: string): string {
  return [
    `You translate one paragraph of a plain-text file for a reader of ${language}.`,
    `Reply with a JSON object whose "text" is the paragraph's translation into ${language} alone, as plain text, with no word of your own.`,
    "The reader sees each character as you write it, so add no mark of Markdown, such as backticks, asterisks, or a # at the start of a line.",
    "Keep these as written: names of files and commands, code, numbers and signs such as 2*3*4 or <TAB>, and URLs.",
    "Give your translation as many lines as the paragraph has, breaking it where the paragraph breaks, so that each line holds what its line of the paragraph says.",
  ].join(" ");
}

// What Haiku is told of a run of whole lines of a file's source, where the page puts each
// translation in its prose's place, so that a comment on a line still names that line and a JSON
// part's path.
function sourceSystemOf(language: string): string {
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
    numbered(EXAMPLE_RUN),
    "takes the reply",
    exampleReplyIn(language),
  ].join(" ");
}

// Slots stand for the prose, as real words could slip into a translation, and would be in one of
// the languages that the page shows.
const EXAMPLE_RUN = '  "note": "<prose>",\n  "port": 8080,\nsay("<prose>"); // <other prose>';

function exampleReplyIn(language: string): string {
  return JSON.stringify({
    translations: [
      { lineNumber: 1, prose: "<prose>", translation: `<prose in ${language}>` },
      { lineNumber: 3, prose: "<prose>", translation: `<prose in ${language}>` },
      { lineNumber: 3, prose: "<other prose>", translation: `<other prose in ${language}>` },
    ],
  });
}

// The API takes a schema only where each object of it allows no field beyond its own.
function replyOf(properties: Record<string, unknown>): Record<string, unknown> {
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

// The shape of each reply is the provider's structured output, so that Haiku's reply reads as
// JSON with no mark around it, such as a fence of backticks. A run's reply holds nothing of a line
// but its prose, as Haiku slips where it copies the rest: it drops a comma, or breaks a quote.
// The system prompt says the shape too, as a request goes without it where the provider, the model,
// or the organization takes none.
const TEXT_REPLY = replyOf({ text: { type: "string" } });

const TRANSLATIONS_REPLY = replyOf({
  translations: {
    type: "array",
    items: replyOf({
      lineNumber: { type: "integer" },
      prose: { type: "string" },
      translation: { type: "string" },
    }),
  },
});

const TEXT_SHAPE = 'Haiku\'s translation must be a JSON object whose "text" is the translation';

const TRANSLATIONS_SHAPE =
  'Haiku\'s translation must be a JSON object whose "translations" holds each piece of prose that it translated, as the "lineNumber" of its line, its "prose", and its "translation"';

const ProseTranslation = JsonObject(
  {
    lineNumber: v.number(TRANSLATIONS_SHAPE),
    prose: v.string(TRANSLATIONS_SHAPE),
    translation: v.string(TRANSLATIONS_SHAPE),
  },
  TRANSLATIONS_SHAPE,
);

const Text = JsonObject({ text: v.string(TEXT_SHAPE) }, TEXT_SHAPE);

// TODO(rn@ccpm): task 004 drops "text", as a text file then goes by its source, its lines in runs.
const FORMS = {
  markdown: {
    systemOf: markdownSystemOf,
    schema: TEXT_REPLY,
    reply: Text,
    shape: TEXT_SHAPE,
  },
  text: {
    systemOf: textSystemOf,
    schema: TEXT_REPLY,
    reply: Text,
    shape: TEXT_SHAPE,
  },
  source: {
    systemOf: sourceSystemOf,
    schema: TRANSLATIONS_REPLY,
    reply: JsonObject(
      { translations: v.array(ProseTranslation, TRANSLATIONS_SHAPE) },
      TRANSLATIONS_SHAPE,
    ),
    shape: TRANSLATIONS_SHAPE,
  },
} as const;

// Each line goes with its number, so that Haiku counts none, and apart from it, so that the number
// doesn't slip into the translated text.
function numbered(run: string): string {
  const lines = run.split("\n").map((text, index) => ({ lineNumber: index + 1, text }));
  return JSON.stringify({ lines });
}

const BLOCK = 'a translation\'s "text" must be the block to translate';

// The block goes to Haiku as it came, its spaces at its ends kept.
const Translation = JsonObject(
  {
    text: v.pipe(
      v.string(BLOCK),
      v.check((text) => text.trim() !== "", BLOCK),
    ),
    language: v.picklist(["en", "ja"], 'a translation\'s "language" must be "en" or "ja"'),
    form: v.picklist(
      ["markdown", "text", "source"],
      'a translation\'s "form" must be "markdown", "text", or "source"',
    ),
  },
  "a translation must be a JSON object",
);

export function translateRequest(params: Record<string, unknown>): Completion {
  const { text, language, form } = parsed(Translation, params);
  return {
    model: "haiku",
    system: FORMS[form].systemOf(LANGUAGES[language]),
    prompt: form === "source" ? numbered(text) : text,
    maxTokens: MAX_TOKENS,
    schema: FORMS[form].schema,
  };
}

function jsonIn(reply: string, shape: string): unknown {
  try {
    return JSON.parse(reply);
  } catch (error) {
    /* istanbul ignore if -- JSON.parse() throws SyntaxError alone */
    if (!(error instanceof SyntaxError)) throw error;
    throw new WrongMessage(`${shape}, not ${shown(reply)}`);
  }
}

// The reply is read whether or not the request carried the schema, as a reply cut short by the
// cap of tokens breaks the shape either way.
export function translatedOf(
  completed: Completed,
  params: Record<string, unknown>,
):
  | { text: string }
  | { translations: v.InferOutput<typeof ProseTranslation>[] }
  | { error: string } {
  if (!completed.isAnswered) {
    return { error: `spot: Haiku didn't translate the block: ${completed.reason}` };
  }
  const { reply, shape } = FORMS[parsed(Translation, params).form];
  try {
    const read = parsed(reply, jsonIn(completed.text, shape));
    return "translations" in read
      ? { translations: read.translations }
      : { text: read.text.trim() };
  } catch (error) {
    /* istanbul ignore if -- parsed() and jsonIn() throw WrongMessage alone */
    if (!(error instanceof WrongMessage)) throw error;
    return { error: `spot: ${error.message}` };
  }
}
