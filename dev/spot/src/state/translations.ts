// What the page knows of the translations of a file's prose into the language that it shows: each
// block that Haiku has put into a language through the mod, kept by the browser beyond the page's
// life, and which blocks wait for it, so that a block goes to Haiku once in each language, and a
// file opened again, or edited, sends only the blocks that Haiku hasn't put into it yet.
import type { Accessor } from "solid-js";
import * as v from "valibot";
import { fieldOf, readAnswer } from "../api/server";
import { language, t, type LanguageName } from "../i18n/language";
import { writtenIn } from "../i18n/written";
import { ask, link, textOf } from "./commands";
import { createLasting } from "./lasting";
import { showError } from "./notices";
import type { FileProse } from "./passages";
import { type ProseTranslation, withProseTranslated } from "./proseInPlace";

/**
 * `of` gives a block's translation once it has come, and undefined while the block shows as written.
 * `isComing` is true until the last block that the page asked for has come or failed.
 */
export type FileTranslation = {
  of: (text: string) => string | undefined;
  isComing: () => boolean;
};

// TODO(rn@ccpm): 003 fills this for the form "markdown", and 005 for "source", whose pieces go into
// their lines by proseInPlace.ts. While keptTranslations.ts keeps no names of the file, one passage
// goes at a time, each cut to the picked model's `first`, until a reply gives the names. The rest
// then go cut to its `rest`, at most AT_ONCE at once over all files. A call made while an earlier
// one still waits for the file's names waits with it, as after an edit.
// A block that a reply leaves out is told of once, as "spot: Claude's translation leaves out some
// parts, so they show as written". Where a piece's line lies in no run of its passage, the browser
// keeps none of that passage's runs, as nothing tells whose piece it is, and the user is told so in
// the words of `notice.unplacedTranslation`, as where a piece doesn't fit into its line.
/**
 * Read where a component runs, as it asks for what the file still lacks in the language and by the
 * model in use, and reads each translation as it comes. Undefined where the file's `words` are
 * mostly in the language in use already.
 */
export function translationOfFile(_file: FileProse): FileTranslation | undefined {
  throw new Error("translationOfFile() isn't built yet");
}

// TODO(rn@ccpm): 004 and 005 bring the last views that ask for a block alone to translationOfFile(),
// and 005 then removes translationOf(), translatorOf(), and what only they use, with their cases.

// At most this many blocks go to Haiku at once, in the order the page reads them, the first ones
// down the file first, so that the top of the file reads in the page's language soonest and the
// blocks of a long file come in no burst that the API's rate limit turns away.
const AT_ONCE = 8;

const KEPT = "spot.translation:";

/**
 * The form of a block that the page shows translated: "markdown", a block of a Markdown file, whose
 * translation the page renders as Markdown; or "source", a run of whole lines of a file's source,
 * whose prose alone the page draws translated, each piece in its place.
 */
export type Form = "markdown" | "source";

function proseTranslationsOf(result: unknown): ProseTranslation[] {
  const not = t("notice.notProseTranslations");
  const Translation = v.object(
    { lineNumber: v.number(not), prose: v.string(not), translation: v.string(not) },
    not,
  );
  return readAnswer(v.array(Translation, not), fieldOf(result, "translations", not));
}

type Block = { key: string; source: string; to: LanguageName; form: Form };

// Each made at the first read of its block, from what the browser kept of it where it kept the
// block, so that the block goes to Haiku once in each language.
const translations = new Map<string, Accessor<string | undefined>>();
const waiting: (() => void)[] = [];
let running = 0;
// Each reason that a translation failed that the user has heard, as every block of a file fails
// alike.
const told = new Set<string>();

function keptOf(key: string): string | undefined {
  return localStorage.getItem(KEPT + key) ?? undefined;
}

// Only the translations go, as another page of the same address keeps its own in the same room.
function forgetKept(): void {
  for (const name of Object.keys(localStorage)) {
    if (name.startsWith(KEPT)) localStorage.removeItem(name);
  }
}

// The translations kept before may give way, as a block that the user reads again goes to Haiku
// once more.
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

async function takeTurn(): Promise<void> {
  if (running < AT_ONCE) {
    running += 1;
    return;
  }
  await new Promise<void>((resolve) => waiting.push(resolve));
}

function passTurn(): void {
  const next = waiting.shift();
  if (next === undefined) running -= 1;
  else next();
}

function tellOnce(error: Error): void {
  if (told.has(error.message)) return;
  told.add(error.message);
  showError(error);
}

async function translate(block: Block): Promise<string | undefined> {
  await takeTurn();
  try {
    const result = await ask("translate", {
      text: block.source,
      language: block.to,
      form: block.form,
    });
    const { shown, isWhole } =
      block.form === "source"
        ? withProseTranslated(block.source, proseTranslationsOf(result))
        : { shown: textOf(result, "text", "translate"), isWhole: true };
    // The browser keeps no run with a line left out, so that the page asks for that line again once
    // the user opens it anew.
    if (isWhole) keep(block.key, shown);
    else tellOnce(new Error(t("notice.unplacedTranslation")));
    return shown;
  } catch (error) {
    /* istanbul ignore if -- ask(), proseTranslationsOf(), and textOf() throw Error alone */
    if (!(error instanceof Error)) throw error;
    // The block stays as written. Where the link to the session ended, session.ts has told why.
    if (link() !== "lost") tellOnce(error);
    return undefined;
  } finally {
    passTurn();
  }
}

export function translationOf(source: string, form: Form): string | undefined {
  const to = language();
  const key = `${to}\n${form}\n${source}`;
  let translation = translations.get(key);
  if (translation === undefined) {
    const kept = keptOf(key);
    const block = { key, source, to, form };
    translation = kept === undefined ? createLasting(() => translate(block)) : () => kept;
    translations.set(key, translation);
  }
  return translation();
}

/**
 * For the prose of a rendered file alone, where most letters are prose: written in the language in
 * use, or holding no letter, it reads as written, and none of its blocks goes to Haiku.
 */
export function translatorOf(
  prose: string[],
): ((source: string) => string | undefined) | undefined {
  const written = writtenIn(prose);
  if (written === undefined || written === language()) return undefined;
  return (source) => translationOf(source, "markdown");
}
