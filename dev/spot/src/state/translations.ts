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

// At most this many blocks go to Haiku at once, in the order the page reads them, the first ones
// down the file first, so that the top of the file reads in the page's language soonest and the
// blocks of a long file come in no burst that the API's rate limit turns away.
const AT_ONCE = 8;

const KEPT = "spot.translation:";

// TODO(rn@ccpm): task 004 drops "text", as a text file then goes by its source.
/**
 * The form of a block that the page shows translated: "markdown", a block of a Markdown file, whose
 * translation the page renders as Markdown; "text", a paragraph of a text file, whose translation
 * the page shows character for character, its line breaks kept; or "source", a run of whole lines
 * of a file's source, whose translation the page draws in place of the run, line for line.
 */
export type Form = "markdown" | "text" | "source";

type NumberedLine = { number: number; line: string };

function numberedLinesOf(result: unknown): NumberedLine[] {
  const not = t("notice.notNumberedLines");
  const Line = v.object({ number: v.number(not), line: v.string(not) }, not);
  return readAnswer(v.array(Line, not), fieldOf(result, "lines", not));
}

// It throws an Error that tells the user why the run stays as written where a line's number leaves
// in doubt which line it means, as a comment on it could then name a line that the user didn't
// read. Each line takes the spaces that start its line of the run, as indentation isn't prose, and
// Haiku doesn't always keep it.
function inPlace(source: string, translated: readonly NumberedLine[]): string {
  const written = source.split("\n");
  const shown = new Map<number, string>();
  for (const { number, line } of translated) {
    const replaced = written[number - 1];
    if (replaced === undefined) throw new Error(t("notice.lineOutside", written.length, number));
    if (shown.has(number)) throw new Error(t("notice.lineTwice", written.length, number));
    shown.set(number, indentOf(replaced) + line.trimStart());
  }
  return written.map((line, index) => shown.get(index + 1) ?? line).join("\n");
}

function indentOf(line: string): string {
  return line.slice(0, line.length - line.trimStart().length);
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

async function translate(block: Block): Promise<string | undefined> {
  await takeTurn();
  try {
    const result = await ask("translate", {
      text: block.source,
      language: block.to,
      form: block.form,
    });
    const shown =
      block.form === "source"
        ? inPlace(block.source, numberedLinesOf(result))
        : textOf(result, "text", "translate");
    keep(block.key, shown);
    return shown;
  } catch (error) {
    /* istanbul ignore if -- ask(), numberedLinesOf(), inPlace(), and textOf() throw Error alone */
    if (!(error instanceof Error)) throw error;
    // The block stays as written. Where the link to the session ended, session.ts has told why.
    if (link() === "lost" || told.has(error.message)) return undefined;
    told.add(error.message);
    showError(error);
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
 * Prose written in the language in use, or holding no letter, reads as written, and none of its
 * blocks goes to Haiku.
 */
export function translatorOf(
  prose: string[],
  form: Form,
): ((source: string) => string | undefined) | undefined {
  const written = writtenIn(prose);
  if (written === undefined || written === language()) return undefined;
  return (source) => translationOf(source, form);
}
