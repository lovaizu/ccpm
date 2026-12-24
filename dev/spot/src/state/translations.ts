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

export type FileTranslation = {
  of: (text: string) => string | undefined;
  isComing: () => boolean;
};

function isAsWritten(words: readonly string[]): boolean {
  const written = writtenIn(words);
  return written === undefined || written === language();
}

type Block = FileProse["blocks"][number];

type Settled = { translation: string | undefined };

type Passage = { side: FileProse; blocks: readonly Block[] };

type Asking = {
  by: Written;
  sides: readonly FileProse[];
  settledByText: Map<string, Accessor<Settled | undefined>>;
  unsentByText: Map<string, (settled: Settled) => void>;
  isNaming: boolean;
};

const askings = new Map<string, Asking>();
const { inUse: translationModel } = useTranslationModel();

function askingOf(by: Written, sides: readonly FileProse[]): Asking {
  const key = JSON.stringify([by.model, by.language, by.form, by.path]);
  const asking = askings.get(key) ?? {
    by,
    sides,
    settledByText: new Map(),
    unsentByText: new Map(),
    isNaming: false,
  };
  asking.sides = sides;
  askings.set(key, asking);
  return asking;
}

function settledOf(asking: Asking, text: string): Accessor<Settled | undefined> {
  const known = asking.settledByText.get(text);
  if (known !== undefined) return known;
  const kept = keptTranslation(asking.by, text);
  const coming = Promise.withResolvers<Settled>();
  const settled =
    kept === undefined ? createLasting(() => coming.promise) : () => ({ translation: kept });
  if (kept === undefined) asking.unsentByText.set(text, coming.resolve);
  asking.settledByText.set(text, settled);
  return settled;
}

function unsentPassages({ sides, unsentByText }: Asking, mostChars: number): Passage[] {
  const taken = new Set<string>();
  return sides.flatMap((side) => {
    const blocks = side.blocks.filter(({ text }) => {
      if (!unsentByText.has(text) || taken.has(text)) return false;
      taken.add(text);
      return true;
    });
    return passagesOf(blocks, mostChars).map((passage) => ({ side, blocks: passage }));
  });
}

type Came = {
  names: readonly Name[];
  shownById: ReadonlyMap<number, string>;
  /** The browser keeps these alone, as the others go again on a page opened anew. */
  wholeIds: ReadonlySet<number>;
};

function cameAsBlocks(result: unknown, passage: readonly Block[]): Came {
  const { names, blocks } = readByServer(blocksTranslatedOf, result, (why) =>
    t("notice.badTranslation", why),
  );
  const came = new Map(blocks.flatMap(({ id, text }) => (text.trim() === "" ? [] : [[id, text]])));
  const shownById = new Map(
    passage.flatMap((block) => {
      const translation = translationIn(came, block);
      return translation === undefined ? [] : [[block.id, translation]];
    }),
  );
  if (shownById.size < passage.length) tellOnce(new Error(t("notice.leftOutTranslation")));
  return { names, shownById, wholeIds: new Set(shownById.keys()) };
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
  const wholeIds = new Set(
    placed.flatMap(({ id, isWhole }) => (isEachPlaced && isWhole ? [id] : [])),
  );
  if (wholeIds.size < passage.length) tellOnce(new Error(t("notice.unplacedTranslation")));
  return { names, shownById: new Map(placed.map(({ id, shown }) => [id, shown])), wholeIds };
}

async function translationsByIdOf(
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
    const { names, shownById, wholeIds } = (form === "source" ? cameAsPieces : cameAsBlocks)(
      result,
      blocks,
    );
    const before = keptNames(by, sides) ?? [];
    const named = new Set(before.map(({ written }) => written));
    for (const { id, text } of blocks) {
      const translation = shownById.get(id);
      if (translation !== undefined && wholeIds.has(id)) keepTranslation(by, text, translation);
    }
    // After the translations, as a full storage lets go of the names too.
    keepNames(by, [...before, ...names.filter(({ written }) => !named.has(written))]);
    return shownById;
  } catch (error) {
    tellFailed(error);
    return new Map();
  } finally {
    passTurn();
  }
}

async function translatePassage(asking: Asking, passage: Passage): Promise<void> {
  const settling = passage.blocks.map(({ id, text }) => {
    const settle = asking.unsentByText.get(text);
    asking.unsentByText.delete(text);
    return { id, settle };
  });
  const cameById = await translationsByIdOf(asking, passage);
  for (const { id, settle } of settling) settle?.({ translation: cameById.get(id) });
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
 * Read where a component runs, so that the file is asked for again once the user picks another
 * language or model.
 */
export function translationOfFile(file: FileProse): FileTranslation | undefined {
  if (file.words !== undefined && isAsWritten(file.words)) return undefined;
  return translationOfSides([file]);
}

/**
 * Read as translationOfFile() is. The sides go as one file, so that they share its names, and what
 * stands on both goes once.
 */
export function translationOfSides(sides: readonly [FileProse, ...FileProse[]]): FileTranslation {
  const [{ path, form }] = sides;
  const asking = askingOf({ language: language(), model: translationModel(), path, form }, sides);
  const shown = new Map(
    sides.flatMap(({ blocks }) => blocks.map(({ text }) => [text, settledOf(asking, text)])),
  );
  void sendUnsent(asking);
  return {
    of: (text) => shown.get(text)?.()?.translation,
    isComing: () => [...shown.values()].some((settled) => settled() === undefined),
  };
}

// So few that a long file sends no burst that the API's rate limit turns away.
const REQUESTS_AT_ONCE = 8;

// First come, first served, so that the top of a file reads in the page's language soonest.
const waiting: (() => void)[] = [];
let running = 0;
// Every passage of a file fails alike, which would tell the user one reason many times.
const told = new Set<string>();

async function takeTurn(): Promise<void> {
  if (running < REQUESTS_AT_ONCE) {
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

function tellFailed(error: unknown): void {
  /* istanbul ignore if -- ask() and each check of its result throw Error alone */
  if (!(error instanceof Error)) throw error;
  // Where the link to the session ended, session.ts has told why.
  if (link() !== "lost") tellOnce(error);
}
