// What the page knows of the translations of a file's prose into the language that it shows, and
// which blocks go to the model when, so that a block goes once to each model in each language, and a
// file opened again, or edited, sends only the blocks that the model hasn't put into it yet.
import { type Accessor, createSignal } from "solid-js";
import {
  type Name,
  namesCameOf,
  type PassageAsked,
  passageEndedOf,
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
import { showError } from "./notices";
import { type HowEnded, type Reply, replyTo } from "./passageReply";
import {
  askedOf,
  type FileBlock,
  type FileProse,
  FIRST_PASSAGE_CHARS,
  namesAskedOf,
  PASSAGE_CHARS,
  passagesOf,
} from "./passages";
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

type Shown = { translation?: string; isComing: boolean };

type Passage = { side: FileProse; blocks: readonly FileBlock[] };

type Asking = {
  by: Written;
  sides: readonly FileProse[];
  shownByText: Map<string, Accessor<Shown>>;
  unsentByText: Map<string, (shown: Shown) => void>;
  /** While the first passage's first translation, or the file's names, are still to come. */
  isOpening: boolean;
};

const askings = new Map<string, Asking>();
const [translationModel] = useTranslationModel();

function askingOf(by: Written, sides: readonly FileProse[]): Asking {
  const key = JSON.stringify([by.model, by.language, by.form, by.path]);
  const asking = askings.get(key) ?? {
    by,
    sides,
    shownByText: new Map(),
    unsentByText: new Map(),
    isOpening: false,
  };
  asking.sides = sides;
  askings.set(key, asking);
  return asking;
}

function shownLater({ unsentByText }: Asking, text: string): Accessor<Shown> {
  // A part of a passage leaves most of its blocks as they show already.
  const equals = (one: Shown, other: Shown) =>
    one.translation === other.translation && one.isComing === other.isComing;
  const [shown, setShown] = createSignal<Shown>({ isComing: true }, { equals });
  unsentByText.set(text, setShown);
  return shown;
}

function shownOf(asking: Asking, text: string): Accessor<Shown> {
  const known = asking.shownByText.get(text);
  if (known !== undefined) return known;
  const translation = keptTranslation(asking.by, text);
  const shown =
    translation === undefined ? shownLater(asking, text) : () => ({ translation, isComing: false });
  asking.shownByText.set(text, shown);
  return shown;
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
const REQUESTS_AT_ONCE = 16;

const inTurn = createTurns(REQUESTS_AT_ONCE);

const comingNames = new Map<string, Promise<Name[] | undefined>>();

async function askForNames(by: Written, side: FileProse): Promise<Name[] | undefined> {
  try {
    const asked = namesAskedOf(side, by.language);
    const names = namesCameOf(await inTurn(() => ask("names", asked), "ahead"));
    keepNames(by, names);
    return names;
  } catch (error) {
    /* istanbul ignore if -- ask() and the check of the names throw Error alone */
    if (!(error instanceof Error)) throw error;
    // The translation goes on without them, so nothing that the user asked for has failed.
    return undefined;
  }
}

// Both models translate by one list, so a file asks for it once, whichever of them is picked as it
// comes.
function namesOf(by: Written, side: FileProse): Promise<Name[] | undefined> {
  const key = JSON.stringify([by.language, by.path]);
  const coming =
    comingNames.get(key) ?? askForNames(by, side).finally(() => comingNames.delete(key));
  comingNames.set(key, coming);
  return coming;
}

async function endOf(
  asked: PassageAsked,
  blocks: readonly FileBlock[],
  reply: Reply,
  onPart: () => void,
): Promise<HowEnded> {
  try {
    const result = await ask("passage", asked, {
      onPart: (part) => {
        reply.take(part);
        onPart();
      },
    });
    const badly = (why: string) => t("notice.badTranslation", why);
    const { unreadable } = readByServer(passageEndedOf, result, badly);
    if (unreadable !== undefined) {
      tellOnce(new Error(badly(unreadable)));
      return "unreadable";
    }
    if (reply.idsToKeep("whole").size < blocks.length) tellOnce(new Error(reply.lack()));
    return "whole";
  } catch (error) {
    tellFailed(error);
    return "cut";
  }
}

async function showPassage(
  by: Written,
  { side, blocks }: Passage,
  names: Name[] | undefined,
  show: (shownById: ReadonlyMap<number, string>, isComing: boolean) => void,
): Promise<void> {
  const { language, model, form } = by;
  const reply = replyTo(form, blocks);
  const asked = askedOf(side, blocks, { language, model, names });
  const ended = await endOf(asked, blocks, reply, () => show(reply.shownById(), true));
  const shownById = reply.shownById();
  show(shownById, false);
  const toKeep = reply.idsToKeep(ended);
  for (const { id, text } of blocks) {
    // A run with nothing to translate is kept as it's written, so that it doesn't go again.
    if (toKeep.has(id)) keepTranslation(by, text, shownById.get(id) ?? text);
  }
}

function translatePassage(
  { by, unsentByText }: Asking,
  passage: Passage,
  names: Name[] | undefined,
  ahead?: "ahead",
): { firstCameOrEnded: Promise<void> } {
  const showing = passage.blocks.map(({ id, text }) => {
    const show = unsentByText.get(text);
    unsentByText.delete(text);
    return { id, show };
  });
  const firstCameOrEnded = Promise.withResolvers<void>();
  const show = (shownById: ReadonlyMap<number, string>, isComing: boolean) => {
    for (const { id, show } of showing) show?.({ translation: shownById.get(id), isComing });
    firstCameOrEnded.resolve();
  };
  void inTurn(() => showPassage(by, passage, names, show), ahead);
  return { firstCameOrEnded: firstCameOrEnded.promise };
}

async function sendUnsent(asking: Asking): Promise<void> {
  if (asking.isOpening) return;
  const [opening] = unsentPassages(asking, FIRST_PASSAGE_CHARS);
  if (opening === undefined) return;
  asking.isOpening = true;
  const kept = keptNames(asking.by, asking.sides);
  const { firstCameOrEnded } = translatePassage(asking, opening, kept, "ahead");
  const names = kept ?? (await namesOf(asking.by, opening.side));
  // By then the API holds the whole file in its cache, where the others find it.
  await firstCameOrEnded;
  asking.isOpening = false;
  // As the file stands now, as an edit meanwhile gives `asking` other sides.
  for (const passage of unsentPassages(asking, PASSAGE_CHARS[asking.by.model])) {
    translatePassage(asking, passage, names);
  }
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
    sides.flatMap(({ blocks }) => blocks.map(({ text }) => [text, shownOf(asking, text)])),
  );
  void sendUnsent(asking);
  return {
    of: (text) => shown.get(text)?.().translation,
    isComing: () => [...shown.values()].some((each) => each().isComing),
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
