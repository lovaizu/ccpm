// What Haiku is asked to put a block of a file's prose into the page's language, and which of its
// replies goes back to the page. Its types write out the engine's own, ModelCompleteRequest and
// ModelCompleteResult of "claude-code", as commands.ts, which spot's E2E tests and video read,
// imports this module, and their type checks have none of Claude Code's declarations.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "../server/message";

export type Completion = { model: string; system: string; prompt: string; maxTokens: number };

export type Completed = { isAnswered: true; text: string } | { isAnswered: false; reason: string };

// As the page's i18n/language.ts's LanguageName names them.
const LANGUAGES = { en: "English", ja: "Japanese" } as const;

// A long paragraph of English takes more tokens in Japanese, which the default cap of 1024 cuts.
const MAX_TOKENS = 4096;

// What Haiku is told of a block of a Markdown document, which the page renders from the Markdown
// that Haiku gives back.
function markdownSystemOf(language: string): string {
  return [
    `You translate one block of a Markdown document for a reader of ${language}.`,
    `Reply with the block's translation into ${language} alone, as Markdown, with no word of your own.`,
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
    `Reply with the paragraph's translation into ${language} alone, as plain text, with no word of your own.`,
    "The reader sees each character as you write it, so add no mark of Markdown, such as backticks, asterisks, or a # at the start of a line.",
    "Keep these as written: names of files and commands, code, numbers and signs such as 2*3*4 or <TAB>, and URLs.",
    "Give your translation as many lines as the paragraph has, breaking it where the paragraph breaks, so that each line holds what its line of the paragraph says.",
  ].join(" ");
}

const SYSTEMS = { markdown: markdownSystemOf, text: textSystemOf } as const;

const BLOCK = 'a translation\'s "text" must be the block to translate';

// The block goes to Haiku as it came, its spaces at its ends kept.
const Translation = JsonObject(
  {
    text: v.pipe(
      v.string(BLOCK),
      v.check((text) => text.trim() !== "", BLOCK),
    ),
    language: v.picklist(["en", "ja"], 'a translation\'s "language" must be "en" or "ja"'),
    form: v.picklist(["markdown", "text"], 'a translation\'s "form" must be "markdown" or "text"'),
  },
  "a translation must be a JSON object",
);

export function translateRequest(params: Record<string, unknown>): Completion {
  const { text, language, form } = parsed(Translation, params);
  return {
    model: "haiku",
    system: SYSTEMS[form](LANGUAGES[language]),
    prompt: text,
    maxTokens: MAX_TOKENS,
  };
}

export function translatedOf(completed: Completed): { text: string } | { error: string } {
  if (!completed.isAnswered) {
    return { error: `spot: Haiku didn't translate the block: ${completed.reason}` };
  }
  return { text: completed.text.trim() };
}
