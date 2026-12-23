// What the page knows of the translations of a file's prose into the language that it shows, and
// which blocks go to the model when, so that a block goes once to each model in each language, and a
// file opened again, or edited, sends only the blocks that the model hasn't put into it yet.
import type { Accessor } from "solid-js";
import * as v from "valibot";
import { blocksTranslatedOf } from "../../../../plugins/spot/server/passage";
import { fieldOf, readAnswer, readByServer } from "../api/server";
import { language, t, type LanguageName } from "../i18n/language";
import { writtenIn } from "../i18n/written";
import { ask, link, textOf } from "./commands";
import {
  keepIn,
  keepNames,
  keepTranslation,
  keptIn,
  keptNames,
  keptTranslation,
  type Written,
} from "./keptTranslations";
import { createLasting } from "./lasting";
import { showError } from "./notices";
import { askedOf, type FileProse, PASSAGE_CHARS, passagesOf } from "./passages";
import { useTranslationModel } from "./preferences";
import { type ProseTranslation, withProseTranslated } from "./proseInPlace";

/**
 * `of` gives a block's translation once it has come, and undefined while the block shows as written.
 * `isComing` is true until the last block that the page asked for has come or failed.
 */
export type FileTranslation = {
  of: (text: string) => string | undefined;
  isComing: () => boolean;
};

function isAsWritten(words: readonly string[]): boolean {
  const written = writtenIn(words);
  return written === undefined || written === language();
}

type Block = FileProse["blocks"][number];

/** `text` is undefined where the block stays as written. */
type Settled = { text: string | undefined };

/** What the page asks of one file's prose, `file` as it last stood. */
type Asking = {
  by: Written;
  file: FileProse;
  /** By the text of each block, and undefined while its translation is on its way. */
  settled: Map<string, Accessor<Settled | undefined>>;
  /** By the text of each block that has gone in no passage yet. */
  unsent: Map<string, (settled: Settled) => void>;
  isNaming: boolean;
};

const askings = new Map<string, Asking>();
const { inUse: translationModel } = useTranslationModel();

function askingOf(by: Written, file: FileProse): Asking {
  const key = JSON.stringify([by.model, by.language, by.form, by.path]);
  const asking = askings.get(key) ?? {
    by,
    file,
    settled: new Map(),
    unsent: new Map(),
    isNaming: false,
  };
  askings.set(key, asking);
  return asking;
}

// So that a block that an edit took from the file before it went costs nothing, and goes should it
// come back.
function dropGone(asking: Asking): void {
  const texts = new Set(asking.file.blocks.map(({ text }) => text));
  for (const [text, settle] of asking.unsent) {
    if (texts.has(text)) continue;
    asking.unsent.delete(text);
    asking.settled.delete(text);
    settle({ text: undefined });
  }
}

function settledOf(asking: Asking, text: string): Accessor<Settled | undefined> {
  const known = asking.settled.get(text);
  if (known !== undefined) return known;
  const kept = keptTranslation(asking.by, text);
  const coming = Promise.withResolvers<Settled>();
  const settled = kept === undefined ? createLasting(() => coming.promise) : () => ({ text: kept });
  if (kept === undefined) asking.unsent.set(text, coming.resolve);
  asking.settled.set(text, settled);
  return settled;
}

function unsentIn({ file, unsent }: Asking): Block[] {
  const first = new Map(file.blocks.toReversed().map((block) => [block.text, block]));
  return file.blocks.filter((block) => unsent.has(block.text) && first.get(block.text) === block);
}

/** By the id of each block of the passage that the reply holds. */
async function translationsOf(
  { by, file }: Asking,
  passage: readonly Block[],
): Promise<ReadonlyMap<number, string>> {
  await takeTurn();
  try {
    const { language, model } = by;
    const result = await ask(
      "passage",
      askedOf(file, passage, { language, model, names: keptNames(by, file) }),
    );
    const { names, blocks } = readByServer(blocksTranslatedOf, result, (why) =>
      t("notice.badTranslation", why),
    );
    const came = new Map(
      blocks.flatMap(({ id, text }) => (text.trim() === "" ? [] : [[id, text]])),
    );
    const before = keptNames(by, file) ?? [];
    const named = new Set(before.map(({ written }) => written));
    for (const { id, text } of passage) {
      const translation = came.get(id);
      if (translation === undefined) tellOnce(new Error(t("notice.leftOutTranslation")));
      else keepTranslation(by, text, translation);
    }
    // After the translations, as a full storage lets go of the names too.
    keepNames(by, [...before, ...names.filter(({ written }) => !named.has(written))]);
    return came;
  } catch (error) {
    tellFailed(error);
    return new Map();
  } finally {
    passTurn();
  }
}

async function translatePassage(asking: Asking, passage: readonly Block[]): Promise<void> {
  const settling = passage.map(({ id, text }) => {
    const settle = asking.unsent.get(text);
    asking.unsent.delete(text);
    return { id, settle };
  });
  const came = await translationsOf(asking, passage);
  for (const { id, settle } of settling) settle?.({ text: came.get(id) });
}

async function sendUnsent(asking: Asking): Promise<void> {
  if (asking.isNaming) return;
  const { first, rest } = PASSAGE_CHARS[asking.by.model];
  asking.isNaming = true;
  while (keptNames(asking.by, asking.file) === undefined) {
    const [passage] = passagesOf(unsentIn(asking), first);
    if (passage === undefined) break;
    await translatePassage(asking, passage);
  }
  asking.isNaming = false;
  for (const passage of passagesOf(unsentIn(asking), rest)) void translatePassage(asking, passage);
}

// TODO(rn@ccpm): 005 fills this for the form "source", whose pieces go into their lines by
// proseInPlace.ts. Where a piece's line lies in no run of its passage, the browser keeps none of that
// passage's runs, as nothing tells whose piece it is, and the user is told so in the words of
// `notice.unplacedTranslation`, as where a piece doesn't fit into its line.
/**
 * Read where a component runs, as it asks for what the file still lacks in the language and by the
 * model in use, and reads each translation as it comes. Undefined where the file's `words` are
 * mostly in the language in use already.
 */
export function translationOfFile(file: FileProse): FileTranslation | undefined {
  if (file.words !== undefined && isAsWritten(file.words)) return undefined;
  const { path, form } = file;
  const asking = askingOf({ language: language(), model: translationModel(), path, form }, file);
  asking.file = file;
  dropGone(asking);
  const shown = new Map(file.blocks.map(({ text }) => [text, settledOf(asking, text)]));
  void sendUnsent(asking);
  return {
    of: (text) => shown.get(text)?.()?.text,
    isComing: () => [...shown.values()].some((settled) => settled() === undefined),
  };
}

// TODO(rn@ccpm): 004 and 005 bring the last views that ask for a block alone to translationOfFile(),
// and 005 then removes translationOf(), translatorOf(), and what only they use, with their cases.

// At most this many requests go to the models at once over all files, in the order that the page made
// them, so that the top of a file reads in the page's language soonest and a long file sends no burst
// that the API's rate limit turns away.
const AT_ONCE = 8;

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

type LoneBlock = { key: string; source: string; to: LanguageName; form: Form };

// Each made at the first read of its block, from what the browser kept of it where it kept the
// block, so that the block goes to Haiku once in each language.
const translations = new Map<string, Accessor<string | undefined>>();
const waiting: (() => void)[] = [];
let running = 0;
// Each reason that a translation failed that the user has heard, as every block of a file fails
// alike.
const told = new Set<string>();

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

// What was asked for stays as written.
function tellFailed(error: unknown): void {
  /* istanbul ignore if -- ask() and each check of its result throw Error alone */
  if (!(error instanceof Error)) throw error;
  // Where the link to the session ended, session.ts has told why.
  if (link() !== "lost") tellOnce(error);
}

async function translate(block: LoneBlock): Promise<string | undefined> {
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
    if (isWhole) keepIn(block.key, shown);
    else tellOnce(new Error(t("notice.unplacedTranslation")));
    return shown;
  } catch (error) {
    tellFailed(error);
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
    const kept = keptIn(key);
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
  if (isAsWritten(prose)) return undefined;
  return (source) => translationOf(source, "markdown");
}
