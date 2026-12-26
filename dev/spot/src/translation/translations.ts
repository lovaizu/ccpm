// Which block goes to which model when, and what is kept, so that a block goes once to each model
// in each language, and a file opened again, or edited, sends only the blocks that the model hasn't
// put into it yet.
import { type Accessor, createSignal } from "solid-js";
import type { Language } from "../../../../plugins/spot/contract/languages";
import type { TranslationModel } from "../../../../plugins/spot/contract/models";
import { FIRST_PASSAGE_CHARS, type Name } from "../../../../plugins/spot/contract/translation";
import type { Ask } from "../app/commands";
import type { Link } from "../app/link";
import { showError } from "../elements/notices";
import type { FileBlock, FileProse } from "../features/sheet/fileProse";
import type { FileTranslation, Translate } from "../features/sheet/open";
import type { Words } from "../i18n/words";
import { writtenIn } from "../i18n/written";
import {
  keepNames,
  keepTranslation,
  keptNames,
  keptTranslation,
  namesKeyOf,
  type Written,
} from "./keptTranslations";
import { type Ending, type Reply, replyTo } from "./passageReply";
import { askedOf, laterPassageCharsOf, namesAskedOf, passagesOf } from "./passages";
import { askForNames, askForPassage } from "./translationAnswers";
import { createTurns } from "./turns";

type Shown = { translation?: string; isComing: boolean };

type Passage = { side: FileProse; blocks: readonly FileBlock[] };

type Asking = {
  by: Written;
  sides: readonly FileProse[];
  /** Holds what's still coming too, which the browser's storage doesn't, as it keeps whole ones. */
  shownByText: Map<string, Accessor<Shown>>;
  unsentByText: Map<string, (shown: Shown) => void>;
  /** While the first passage's first translation, or the file's names, are still to come. */
  isOpening: boolean;
  /** The blocks whose asking has ended with no whole translation. */
  unfinished: Set<string>;
};

const askingKeyOf = (by: Written) => JSON.stringify([by.model, by.language, by.form, by.path]);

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

type Show = (
  blocks: readonly FileBlock[],
  shownById: ReadonlyMap<number, string>,
  isComing: boolean,
) => void;

export function makeTranslations({
  ask,
  language,
  model,
  link,
  t,
}: {
  ask: Ask;
  language: Accessor<Language>;
  model: Accessor<TranslationModel>;
  /** As a lost link has told the user why already, so no translation tells it again. */
  link: Link["state"];
  t: Words;
}): Translate & {
  /** For Page alone, which calls it right before it turns `translated` on. */
  askAgain(path: string): void;
} {
  const askings = new Map<string, Asking>();

  function askingOf(by: Written, sides: readonly FileProse[]): Asking {
    const key = askingKeyOf(by);
    const asking = askings.get(key) ?? {
      by,
      sides,
      shownByText: new Map(),
      unsentByText: new Map(),
      isOpening: false,
      unfinished: new Set<string>(),
    };
    asking.sides = sides;
    askings.set(key, asking);
    return asking;
  }

  const inTurn = createTurns(REQUESTS_AT_ONCE);

  const comingNames = new Map<string, Promise<Name[] | undefined>>();

  async function newNamesOf(by: Written, side: FileProse): Promise<Name[] | undefined> {
    try {
      const asked = namesAskedOf(side, by.language);
      const names = await inTurn(() => askForNames(ask, asked), "ahead");
      keepNames(by, names);
      return names;
    } catch (error) {
      /* istanbul ignore if -- askForNames() and keepNames() throw Error alone */
      if (!(error instanceof Error)) throw error;
      // The translation goes on without them, so nothing that the user asked for has failed.
      return undefined;
    }
  }

  // Both models translate by one list, so a file asks for it once, whichever of them is picked as it
  // comes.
  function namesOf(by: Written, side: FileProse): Promise<Name[] | undefined> {
    const key = namesKeyOf(by);
    const coming =
      comingNames.get(key) ?? newNamesOf(by, side).finally(() => comingNames.delete(key));
    comingNames.set(key, coming);
    return coming;
  }

  // Every passage of a file fails alike, which would tell the user one reason many times.
  const told = new Set<string>();

  function tellOnce(error: Error): void {
    if (told.has(error.message)) return;
    told.add(error.message);
    showError(error);
  }

  async function showPassage(
    { by, unfinished }: Pick<Asking, "by" | "unfinished">,
    { side, blocks }: Passage,
    { reply, ...how }: { reply: Reply; names: Name[] | undefined; isAskedAgain: boolean },
    show: Show,
  ): Promise<Ending["again"]> {
    const { language, model } = by;
    const asked = askedOf(side, blocks, { language, model, ...how });
    const { ended, toTell } = await askForPassage(
      { ask, isLost: () => link() === "lost", t },
      asked,
      reply,
      () => show(blocks, reply.shownById(), true),
    );
    const { idsToKeep, again, toTell: toTellOfReply } = reply.end(ended);
    const why = toTell ?? toTellOfReply;
    if (why !== undefined) tellOnce(why);
    const shownById = reply.shownById();
    show(blocks, shownById, false);
    if (again !== undefined) show(again.blocks, again.reply.shownById(), true);
    const askedAgain = new Set(again?.blocks.map(({ id }) => id));
    for (const { id, text } of blocks) {
      // A run with nothing to translate is kept as it's written, so that it doesn't go again.
      if (idsToKeep.has(id)) keepTranslation(by, text, shownById.get(id) ?? text);
      else if (!askedAgain.has(id)) unfinished.add(text);
    }
    return again;
  }

  function translatePassage(
    { by, unsentByText, unfinished }: Asking,
    passage: Passage,
    names: Name[] | undefined,
    ahead?: "ahead",
  ): { firstCameOrEnded: Promise<void> } {
    const setShownById = new Map(
      passage.blocks.map(({ id, text }) => {
        const setShown = unsentByText.get(text);
        unsentByText.delete(text);
        return [id, setShown];
      }),
    );
    const firstCameOrEnded = Promise.withResolvers<void>();
    const show: Show = (blocks, shownById, isComing) => {
      for (const { id } of blocks)
        setShownById.get(id)?.({ translation: shownById.get(id), isComing });
      firstCameOrEnded.resolve();
    };
    const send = async (blocks: readonly FileBlock[], reply: Reply, isAskedAgain: boolean) => {
      const how = { reply, names, isAskedAgain };
      const again = await inTurn(
        () => showPassage({ by, unfinished }, { side: passage.side, blocks }, how, show),
        ahead,
      );
      if (again !== undefined) await send(again.blocks, again.reply, true);
    };
    void send(passage.blocks, replyTo(passage.side, by.language, passage.blocks, t), false);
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
    for (const passage of unsentPassages(asking, laterPassageCharsOf(asking.by.model))) {
      translatePassage(asking, passage, names);
    }
  }

  function needsNoTranslation(words: readonly string[]): boolean {
    const written = writtenIn(words);
    return written === undefined || written === language();
  }

  function sidesOf(sides: readonly [FileProse, ...FileProse[]]): FileTranslation {
    const [{ path, form }] = sides;
    const asking = askingOf({ language: language(), model: model(), path, form }, sides);
    const shown = new Map(
      sides.flatMap(({ blocks }) => blocks.map(({ text }) => [text, shownOf(asking, text)])),
    );
    void sendUnsent(asking);
    return {
      of: (text) => shown.get(text)?.().translation,
      isComing: () => [...shown.values()].some((each) => each().isComing),
    };
  }

  return {
    file(file) {
      if (file.words !== undefined && needsNoTranslation(file.words)) return undefined;
      return sidesOf([file]);
    },
    sides: sidesOf,
    askAgain(path) {
      for (const asking of askings.values()) {
        if (asking.by.path !== path) continue;
        for (const text of asking.unfinished) asking.shownByText.delete(text);
        asking.unfinished.clear();
      }
      told.clear();
    },
  };
}
