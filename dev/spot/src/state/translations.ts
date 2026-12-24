// What the page knows of the translations of a file's prose into the language that it shows, and
// which blocks go to the model when, so that a block goes once to each model in each language, and a
// file opened again, or edited, sends only the blocks that the model hasn't put into it yet.
import type { Accessor } from "solid-js";
import { language } from "../i18n/language";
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
import { type Came, cameOf } from "./passageReply";
import { askedOf, type FileBlock, type FileProse, PASSAGE_CHARS, passagesOf } from "./passages";
import { useTranslationModel } from "./preferences";
import { createTurns } from "./turns";

export type FileTranslation = {
  of: (text: string) => string | undefined;
  isComing: () => boolean;
};

function needsNoTranslation(words: readonly string[]): boolean {
  const written = writtenIn(words);
  return written === undefined || written === language();
}

type Settled = { translation: string | undefined };

type Passage = { side: FileProse; blocks: readonly FileBlock[] };

type Asking = {
  by: Written;
  sides: readonly FileProse[];
  settledByText: Map<string, Accessor<Settled | undefined>>;
  unsentByText: Map<string, (settled: Settled) => void>;
  isNaming: boolean;
};

const askings = new Map<string, Asking>();
const [translationModel] = useTranslationModel();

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

function sentLater({ unsentByText }: Asking, text: string): Accessor<Settled | undefined> {
  const coming = Promise.withResolvers<Settled>();
  unsentByText.set(text, coming.resolve);
  return createLasting(() => coming.promise);
}

function settledOf(asking: Asking, text: string): Accessor<Settled | undefined> {
  const known = asking.settledByText.get(text);
  if (known !== undefined) return known;
  const kept = keptTranslation(asking.by, text);
  const settled = kept === undefined ? sentLater(asking, text) : () => ({ translation: kept });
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

// So few that a long file sends no burst that the API's rate limit turns away.
const REQUESTS_AT_ONCE = 8;

const inTurn = createTurns(REQUESTS_AT_ONCE);

type AskedOfFile = Pick<Asking, "by" | "sides">;

function keepCame({ by, sides }: AskedOfFile, blocks: readonly FileBlock[], came: Came): void {
  const before = keptNames(by, sides) ?? [];
  const named = new Set(before.map(({ written }) => written));
  for (const { id, text } of blocks) {
    const translation = came.shownById.get(id);
    if (translation !== undefined && came.wholeIds.has(id)) keepTranslation(by, text, translation);
  }
  // After the translations, as a full storage lets go of the names too.
  keepNames(by, [...before, ...came.names.filter(({ written }) => !named.has(written))]);
}

async function shownByIdOf(
  { by, sides }: AskedOfFile,
  { side, blocks }: Passage,
): Promise<Came["shownById"]> {
  const { language, model, form } = by;
  try {
    const asked = askedOf(side, blocks, { language, model, names: keptNames(by, sides) });
    const came = cameOf(form, await ask("passage", asked), blocks);
    if (came.lack !== undefined) tellOnce(new Error(came.lack));
    keepCame({ by, sides }, blocks, came);
    return came.shownById;
  } catch (error) {
    tellFailed(error);
    return new Map();
  }
}

async function translatePassage(asking: Asking, passage: Passage): Promise<void> {
  // As the file stands now, as an edit while the passage waits gives `asking` other sides.
  const { by, sides } = asking;
  const settling = passage.blocks.map(({ id, text }) => {
    const settle = asking.unsentByText.get(text);
    asking.unsentByText.delete(text);
    return { id, settle };
  });
  const shownById = await inTurn(() => shownByIdOf({ by, sides }, passage));
  for (const { id, settle } of settling) settle?.({ translation: shownById.get(id) });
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
  if (file.words !== undefined && needsNoTranslation(file.words)) return undefined;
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

// Every passage of a file fails alike, which would tell the user one reason many times.
const told = new Set<string>();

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
