// What the page knows of the translations of a file's prose into the language that it shows, and
// which blocks go to the model when, so that a block goes once to each model in each language, and a
// file opened again, or edited, sends only the blocks that the model hasn't put into it yet.
import type { Accessor } from "solid-js";
import {
  blocksTranslatedOf,
  type Name,
  piecesTranslatedOf,
} from "../../../../plugins/spot/server/passage";
import { readByServer } from "../api/server";
import { language, t } from "../i18n/language";
import { writtenIn } from "../i18n/written";
import { ask, link } from "./commands";
import {
  keepNames,
  keepTranslation,
  keptNames,
  keptTranslation,
  type Written,
} from "./keptTranslations";
import { createLasting } from "./lasting";
import { showError } from "./notices";
import { askedOf, type FileProse, PASSAGE_CHARS, passagesOf, translationIn } from "./passages";
import { useTranslationModel } from "./preferences";
import { withProseTranslated } from "./proseInPlace";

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

type Passage = { side: FileProse; blocks: readonly Block[] };

/** What the page asks of one file's prose, `sides` as they last stood. */
type Asking = {
  by: Written;
  sides: readonly FileProse[];
  /** By the text of each block, and undefined while its translation is on its way. */
  settled: Map<string, Accessor<Settled | undefined>>;
  /** By the text of each block that has gone in no passage yet. */
  unsent: Map<string, (settled: Settled) => void>;
  isNaming: boolean;
};

const askings = new Map<string, Asking>();
const { inUse: translationModel } = useTranslationModel();

function askingOf(by: Written, sides: readonly FileProse[]): Asking {
  const key = JSON.stringify([by.model, by.language, by.form, by.path]);
  const asking = askings.get(key) ?? {
    by,
    sides,
    settled: new Map(),
    unsent: new Map(),
    isNaming: false,
  };
  asking.sides = sides;
  askings.set(key, asking);
  return asking;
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

/** A text that several places or both sides hold goes once, from the first of them. */
function unsentPassages({ sides, unsent }: Asking, mostChars: number): Passage[] {
  const taken = new Set<string>();
  return sides.flatMap((side) => {
    const blocks = side.blocks.filter(({ text }) => {
      if (!unsent.has(text) || taken.has(text)) return false;
      taken.add(text);
      return true;
    });
    return passagesOf(blocks, mostChars).map((passage) => ({ side, blocks: passage }));
  });
}

/**
 * `texts` holds what the passage's blocks show, by id. `whole` holds the ids of those that the
 * browser keeps, as the others go again on a page opened anew.
 */
type Came = {
  names: readonly Name[];
  texts: ReadonlyMap<number, string>;
  whole: ReadonlySet<number>;
};

function cameAsBlocks(result: unknown, passage: readonly Block[]): Came {
  const { names, blocks } = readByServer(blocksTranslatedOf, result, (why) =>
    t("notice.badTranslation", why),
  );
  const came = new Map(blocks.flatMap(({ id, text }) => (text.trim() === "" ? [] : [[id, text]])));
  const texts = new Map(
    passage.flatMap((block) => {
      const translation = translationIn(came, block);
      return translation === undefined ? [] : [[block.id, translation]];
    }),
  );
  if (texts.size < passage.length) tellOnce(new Error(t("notice.leftOutTranslation")));
  return { names, texts, whole: new Set(texts.keys()) };
}

// A piece whose line lies in no run of the passage tells that the reply counts its lines otherwise
// than the file, and nothing tells of which run, so the browser keeps none of them.
function cameAsPieces(result: unknown, passage: readonly Block[]): Came {
  const { names, translations } = readByServer(piecesTranslatedOf, result, (why) =>
    t("notice.badTranslation", why),
  );
  const placed = passage.map(({ id, text }) => {
    const end = id + text.split("\n").length;
    const own = translations.filter(({ lineNumber }) => id <= lineNumber && lineNumber < end);
    const inRun = own.map((piece) => ({ ...piece, lineNumber: piece.lineNumber - id + 1 }));
    return { id, pieces: own.length, ...withProseTranslated(text, inRun) };
  });
  const isEachPlaced = placed.reduce((sum, { pieces }) => sum + pieces, 0) === translations.length;
  const whole = new Set(placed.flatMap(({ id, isWhole }) => (isEachPlaced && isWhole ? [id] : [])));
  if (whole.size < passage.length) tellOnce(new Error(t("notice.unplacedTranslation")));
  return { names, texts: new Map(placed.map(({ id, shown }) => [id, shown])), whole };
}

/** By the id of each block of the passage that shows its translation. */
async function translationsOf(
  { by, sides }: Asking,
  { side, blocks }: Passage,
): Promise<ReadonlyMap<number, string>> {
  await takeTurn();
  try {
    const { language, model, form } = by;
    const result = await ask(
      "passage",
      askedOf(side, blocks, { language, model, names: keptNames(by, sides) }),
    );
    const { names, texts, whole } = (form === "source" ? cameAsPieces : cameAsBlocks)(
      result,
      blocks,
    );
    const before = keptNames(by, sides) ?? [];
    const named = new Set(before.map(({ written }) => written));
    for (const { id, text } of blocks) {
      const translation = texts.get(id);
      if (translation !== undefined && whole.has(id)) keepTranslation(by, text, translation);
    }
    // After the translations, as a full storage lets go of the names too.
    keepNames(by, [...before, ...names.filter(({ written }) => !named.has(written))]);
    return texts;
  } catch (error) {
    tellFailed(error);
    return new Map();
  } finally {
    passTurn();
  }
}

async function translatePassage(asking: Asking, passage: Passage): Promise<void> {
  const settling = passage.blocks.map(({ id, text }) => {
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
  while (keptNames(asking.by, asking.sides) === undefined) {
    const [passage] = unsentPassages(asking, first);
    if (passage === undefined) break;
    await translatePassage(asking, passage);
  }
  asking.isNaming = false;
  for (const passage of unsentPassages(asking, rest)) void translatePassage(asking, passage);
}

/**
 * Read where a component runs, as it asks for what the file still lacks in the language and by the
 * model in use, and reads each translation as it comes. Undefined where the file's `words` are
 * mostly in the language in use already.
 */
export function translationOfFile(file: FileProse): FileTranslation | undefined {
  if (file.words !== undefined && isAsWritten(file.words)) return undefined;
  return translationOfSides([file]);
}

/**
 * As translationOfFile(), for a diff that shows a source as it stood on each side. The sides go as
 * one file, so that they share its names, and what stands on both goes once.
 */
export function translationOfSides(sides: readonly [FileProse, ...FileProse[]]): FileTranslation {
  const [{ path, form }] = sides;
  const asking = askingOf({ language: language(), model: translationModel(), path, form }, sides);
  const shown = new Map(
    sides.flatMap(({ blocks }) => blocks.map(({ text }) => [text, settledOf(asking, text)])),
  );
  void sendUnsent(asking);
  return {
    of: (text) => shown.get(text)?.()?.text,
    isComing: () => [...shown.values()].some((settled) => settled() === undefined),
  };
}

// At most this many requests go to the models at once over all files, in the order that the page made
// them, so that the top of a file reads in the page's language soonest and a long file sends no burst
// that the API's rate limit turns away.
const AT_ONCE = 8;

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
