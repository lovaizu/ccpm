// What Haiku is asked to put a block of a file's prose into the page's language, and which of its
// replies goes back to the page. Its types write out the engine's own, ModelCompleteRequest and
// ModelCompleteResult of "claude-code", as commands.ts, which spot's E2E tests and video read,
// imports this module, and their type checks have none of Claude Code's declarations.

/**
 * A completion that a model is asked, as the engine's `$.model.complete` takes it: the model, the
 * system prompt, the one user message, and the cap of the reply's tokens.
 */
export type Completion = { model: string; system: string; prompt: string; maxTokens: number };

/**
 * A model's reply, as the engine's `$.model.complete` resolves it: its text where it answered, or
 * else the reason that it gave none, such as `aborted`.
 */
export type Completed = { isAnswered: true; text: string } | { isAnswered: false; reason: string };

// The languages that the page shows, by the names that the page gives them, as its
// i18n/language.ts's LanguageName.
const LANGUAGES: ReadonlyMap<unknown, string> = new Map([
  ["en", "English"],
  ["ja", "Japanese"],
]);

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

// What Haiku is told of a block, by the form that the page shows it in.
const SYSTEMS: ReadonlyMap<unknown, (language: string) => string> = new Map([
  ["markdown", markdownSystemOf],
  ["text", textSystemOf],
]);

/**
 * Gives what Haiku is asked of the page's `params`, `{ "text": <a block>, "language": "en" | "ja",
 * "form": "markdown" | "text" }`: the block put into the language that the page shows, English or
 * Japanese, as Markdown where `form` is "markdown", a block of a Markdown file, or as plain text
 * with the block's line breaks kept where it's "text", a paragraph of a plain-text file. Throws
 * Error, naming what it accepts, where `text` holds no text, `language` names neither language, or
 * `form` neither form.
 */
export function translateRequest(params: Record<string, unknown>): Completion {
  const { text, language, form } = params;
  if (typeof text !== "string" || text.trim() === "") {
    throw new Error('a translation\'s "text" must be the block to translate');
  }
  const name = LANGUAGES.get(language);
  if (name === undefined) throw new Error('a translation\'s "language" must be "en" or "ja"');
  const systemOf = SYSTEMS.get(form);
  if (systemOf === undefined) {
    throw new Error('a translation\'s "form" must be "markdown" or "text"');
  }
  return {
    model: "haiku",
    system: systemOf(name),
    prompt: text,
    maxTokens: MAX_TOKENS,
  };
}

/**
 * Gives the page's result of Haiku's `completed` reply: `{ "text": <the translation> }`, its spaces
 * at either end left off, or `{ "error": <why> }`, naming the reason that the engine gave, where
 * Haiku gave no text.
 */
export function translatedOf(completed: Completed): { text: string } | { error: string } {
  if (!completed.isAnswered) {
    return { error: `spot: Haiku didn't translate the block: ${completed.reason}` };
  }
  return { text: completed.text.trim() };
}
