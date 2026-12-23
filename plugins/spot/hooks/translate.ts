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
// The page's features/sheet/runs.ts cuts a file's source into runs whose replies fit it.
const MAX_TOKENS = 8192;

// What Haiku is told of a block of a Markdown document, which the page renders from the Markdown
// that Haiku gives back.
function markdownSystemOf(language: string): string {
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

// What Haiku is told of a run of whole lines of a file's source, where the page puts each
// translation in its prose's place, so that a comment on a line still names that line and a JSON
// part's path.
function sourceSystemOf(language: string): string {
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
    `For example, where <prose> and <other "prose"> stand for the prose of a line and <prose in ${language}> and <other "prose" in ${language}> for your translations of them, the message\n${numbered(EXAMPLE_RUN)}\ntakes the reply\n${exampleReplyIn(language)}`,
  ].join(" ");
}

// Slots stand for the prose, as real words could slip into a translation, and would be in one of
// the languages that the page shows.
const EXAMPLE_RUN = '  "note": "<prose>",\n  "port": 8080,\nsay("<prose>"); // <other "prose">';

function exampleReplyIn(language: string): string {
  return JSON.stringify({
    translations: [
      { lineNumber: 1, prose: "<prose>", translation: `<prose in ${language}>` },
      { lineNumber: 3, prose: "<prose>", translation: `<prose in ${language}>` },
      { lineNumber: 3, prose: '<other "prose">', translation: `<other "prose" in ${language}>` },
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

const Text = JsonObject({ text: v.pipe(v.string(TEXT_SHAPE), v.trim()) }, TEXT_SHAPE);

const Translations = JsonObject(
  { translations: v.array(ProseTranslation, TRANSLATIONS_SHAPE) },
  TRANSLATIONS_SHAPE,
);

const FORMS = {
  markdown: {
    systemOf: markdownSystemOf,
    promptOf: setApart,
    schema: TEXT_REPLY,
    reply: Text,
    shape: TEXT_SHAPE,
  },
  source: {
    systemOf: sourceSystemOf,
    promptOf: numbered,
    schema: TRANSLATIONS_REPLY,
    reply: Translations,
    shape: TRANSLATIONS_SHAPE,
  },
} as const;

// Each line goes with its number, so that Haiku counts none, and as the file holds it, not as JSON,
// as Haiku takes the escapes of JSON for the file's own and copies them into the prose. The mark is
// one that files seldom hold, so that the number doesn't slip into the translated text.
function numbered(run: string): string {
  return run
    .split("\n")
    .map((line, index) => `${index + 1}→${line}`)
    .join("\n");
}

// Haiku takes a short block that stands alone, such as "None", for a message that brings no block,
// and answers it. The tag's name is no HTML element's, so that it reads as none of the block's tags.
function setApart(block: string): string {
  return `<block_to_translate>\n${block}\n</block_to_translate>`;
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
      ["markdown", "source"],
      'a translation\'s "form" must be "markdown" or "source"',
    ),
  },
  "a translation must be a JSON object",
);

export function translateRequest(params: Record<string, unknown>): Completion {
  const { text, language, form } = parsed(Translation, params);
  const { systemOf, promptOf, schema } = FORMS[form];
  return {
    model: "haiku",
    system: systemOf(LANGUAGES[language]),
    prompt: promptOf(text),
    maxTokens: MAX_TOKENS,
    schema,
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
): v.InferOutput<typeof Text> | v.InferOutput<typeof Translations> | { error: string } {
  if (!completed.isAnswered) {
    return { error: `spot: Haiku didn't translate the block: ${completed.reason}` };
  }
  const { reply, shape } = FORMS[parsed(Translation, params).form];
  try {
    return parsed(reply, jsonIn(completed.text, shape));
  } catch (error) {
    /* istanbul ignore if -- parsed() and jsonIn() throw WrongMessage alone */
    if (!(error instanceof WrongMessage)) throw error;
    return { error: `spot: ${error.message}` };
  }
}
