// What the page knows of the translations of a file's prose into the language that it shows: each
// block that Haiku has put into a language through the mod, kept by the browser beyond the page's
// life, and which blocks wait for it, so that a block goes to Haiku once in each language, and a
// file opened again, or edited, sends only the blocks that Haiku hasn't put into it yet.
import { createStore } from "solid-js";
import { language, type LanguageName } from "../i18n/language";
import { writtenIn } from "../i18n/written";
import { ask, textOf } from "./commands";
import { showError } from "./notices";

// At most this many blocks go to Haiku at once, in the order the page reads them, the first ones
// down the file first, so that the top of the file reads in the page's language soonest and the
// blocks of a long file come in no burst that the API's rate limit turns away.
const AT_ONCE = 8;

// What starts the name of each translation that the browser keeps, before the block's key.
const KEPT = "spot.translation:";

/**
 * The form of a block that the page shows translated: "markdown", a block of a Markdown file, whose
 * translation the page renders as Markdown, or "text", a paragraph of a plain-text file, whose
 * translation the page shows character for character, its line breaks kept.
 */
export type Form = "markdown" | "text";

type Block = { key: string; source: string; to: LanguageName; form: Form };

const [translated, setTranslated] = createStore<Record<string, string>>({});
// Each block asked for, in each language, whether it waits, runs, came, or failed.
const asked = new Set<string>();
const waiting: Block[] = [];
let running = 0;
// Each reason that a translation failed that the user has heard, as every block of a file fails
// alike, such as where the link to the session ended.
const told = new Set<string>();

// The translation of the block of `key` that the browser keeps, or undefined where it keeps none.
function keptOf(key: string): string | undefined {
  return localStorage.getItem(KEPT + key) ?? undefined;
}

// Each translation that the browser keeps, as the room that it gives the page fills, while what
// another page of the same address keeps stays.
function forgetKept(): void {
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith(KEPT)) localStorage.removeItem(name);
  }
}

// Where the browser's room for the page is full, the translations kept before give way, as each
// block that the user reads again goes to Haiku once more.
function keep(key: string, text: string): void {
  try {
    localStorage.setItem(KEPT + key, text);
  } catch (error) {
    /* istanbul ignore if -- setItem() throws QuotaExceededError alone */
    if (!(error instanceof DOMException) || error.name !== "QuotaExceededError") throw error;
    forgetKept();
    localStorage.setItem(KEPT + key, text);
  }
}

async function translate(block: Block): Promise<void> {
  try {
    const text = textOf(
      await ask("translate", { text: block.source, language: block.to, form: block.form }),
      "text",
      "translate",
    );
    setTranslated((draft) => {
      draft[block.key] = text;
    });
    keep(block.key, text);
  } catch (error) {
    /* istanbul ignore if -- ask() and textOf() throw Error alone */
    if (!(error instanceof Error)) throw error;
    // The block stays as written.
    if (told.has(error.message)) return;
    told.add(error.message);
    showError(error);
  }
}

function startWaiting(): void {
  while (running < AT_ONCE) {
    const block = waiting.shift();
    if (block === undefined) return;
    running += 1;
    void translate(block).finally(() => {
      running -= 1;
      startWaiting();
    });
  }
}

/**
 * Gives, tracked, the translation of `source`, a block of a file's prose in `form`, into the
 * language in use, as Haiku gave it on this page or on one before, or undefined until it has come,
 * or where it failed. The first time that a block whose translation the browser doesn't keep is
 * read in a language and a form, it goes to Haiku, after the blocks read before it, at most 8 at a time; where
 * its translation fails, the page notifies the user of why, once for each reason. Where the
 * browser's room for the page is full as a translation comes, the browser forgets the translations
 * kept before and keeps that one.
 */
export function translationOf(source: string, form: Form): string | undefined {
  const to = language();
  const key = `${to}\n${form}\n${source}`;
  const shown = translated[key] ?? keptOf(key);
  if (shown === undefined && !asked.has(key)) {
    asked.add(key);
    waiting.push({ key, source, to, form });
    startWaiting();
  }
  return shown;
}

function markdownTranslationOf(source: string): string | undefined {
  return translationOf(source, "markdown");
}

function textTranslationOf(source: string): string | undefined {
  return translationOf(source, "text");
}

// The translation of a block in each form, as translationOf() gives it.
const IN_FORM: Record<Form, (source: string) => string | undefined> = {
  markdown: markdownTranslationOf,
  text: textTranslationOf,
};

/**
 * Gives, tracked, how a file's prose reads, given `prose`, the text of each of its blocks as it
 * reads, and their `form`: the translation of each block, as translationOf() gives it in `form`,
 * where the prose is written in the other language than the one in use, as writtenIn() of
 * i18n/written.ts reads it; or undefined, where it's written in the language in use or holds no
 * letter, as the file then reads as written and none of its blocks goes to Haiku.
 */
export function translatorOf(
  prose: string[],
  form: Form,
): ((source: string) => string | undefined) | undefined {
  const written = writtenIn(prose);
  return written === undefined || written === language() ? undefined : IN_FORM[form];
}
