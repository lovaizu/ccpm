// What a passage's translation gives the page as it comes: how each block of the passage shows, and
// once the reply has ended, which of them the browser may keep and which the reply left out.
import { readByServer } from "../../../../plugins/spot/contract/message";
import {
  blocksPartOf,
  piecesPartOf,
  type PieceTranslated,
  type PassageAsked,
} from "../../../../plugins/spot/contract/translation";
import type { FileBlock, FileProse, FitsLine } from "../features/sheet/fileProse";
import type { Words } from "../i18n/words";
import { sentOf, translationIn } from "./passages";
import { type ProseTranslation, withProseTranslated } from "./proseInPlace";
import { isGivenBackUntranslated, readsAsForeignProse } from "./untranslatedProse";

/** `unreadable` where a part of the reply broke its shape, and `cut` where it broke off. */
export type HowEnded = "whole" | "unreadable" | "cut";

/** What a reply that ended whole left out, and the reply still to come for it. */
type AskedAgain = { blocks: readonly FileBlock[]; reply: Reply };

export type Ending = {
  /** The others go to the model again on a page opened anew. */
  idsToKeep: ReadonlySet<number>;
  again?: AskedAgain;
  /** What the user should know of the parts that stay as written. */
  toTell?: Error;
};

export type Reply = {
  take: (part: unknown) => void;
  shownById: () => ReadonlyMap<number, string>;
  end: (ended: HowEnded) => Ending;
};

/** `replyAgain` is undefined for a reply to what was asked again, as nothing goes a third time. */
function endingOf(
  passage: readonly FileBlock[],
  idsToKeep: ReadonlySet<number>,
  replyAgain: ((left: readonly FileBlock[]) => Reply) | undefined,
  lack: "notice.leftOutTranslation" | "notice.unplacedTranslation",
  t: Words,
): Ending {
  const left = passage.filter(({ id }) => !idsToKeep.has(id));
  if (left.length === 0) return { idsToKeep };
  return replyAgain === undefined
    ? { idsToKeep, toTell: new Error(t(lack)) }
    : { idsToKeep, again: { blocks: left, reply: replyAgain(left) } };
}

type BlocksCame = {
  came: ReadonlyMap<number, string>;
  givenBack: ReadonlyMap<number, string>;
};

/** `before` is what may stand of the reply before, where this one is to what it left out. */
function replyOfBlocks(
  passage: readonly FileBlock[],
  language: PassageAsked["language"],
  t: Words,
  before?: BlocksCame,
): Reply {
  const unreadable = (why: string) => t("notice.badTranslation", why);
  const came = new Map(before?.came);
  const givenBack = new Map(before?.givenBack);
  const asked = sentOf(passage);
  const isGivenBack = (id: number, text: string) =>
    asked.some((block) => {
      // Haiku may give a heading of an HTML file back in its tag. The mod takes Markdown's marks off.
      const tag = `h${block.headingLevel}`;
      const given = text.trim() === `<${tag}>${block.text}</${tag}>` ? block.text : text;
      return block.id === id && isGivenBackUntranslated(block.text, given, language);
    });
  let lastId: number | undefined;
  const placed = (textById: ReadonlyMap<number, string>) =>
    passage.flatMap((block) => {
      const translation = translationIn(textById, block);
      return translation === undefined ? [] : [{ id: block.id, ...translation }];
    });
  const idsWhole = (textById: ReadonlyMap<number, string>) =>
    new Set(placed(textById).flatMap(({ id, isWhole }) => (isWhole ? [id] : [])));
  const idsAnswered = () => idsWhole(new Map([...givenBack, ...came]));
  return {
    take: (part) => {
      for (const { id, text } of readByServer(blocksPartOf, part, unreadable)) {
        const isUntranslated = isGivenBack(id, text);
        // So that a translation of it that the reply before gave stays.
        lastId = isUntranslated ? undefined : id;
        if (isUntranslated) givenBack.set(id, text);
        else if (text.trim() !== "") came.set(id, text);
      }
    },
    shownById: () => new Map(placed(came).map(({ id, shown }) => [id, shown])),
    end: (ended) => {
      if (ended !== "whole") return { idsToKeep: idsWhole(came) };
      // A model that stops before the passage's end at times closes the reply's shape in the middle
      // of a block, which then reads as whole.
      if (lastId !== undefined && idsAnswered().size < passage.length) came.delete(lastId);
      const replyAgain = (left: readonly FileBlock[]) =>
        replyOfBlocks(left, language, t, { came, givenBack });
      // What the model gives back even when asked again, such as a title, rightly stays as written.
      return before === undefined
        ? endingOf(passage, idsWhole(came), replyAgain, "notice.leftOutTranslation", t)
        : endingOf(passage, idsAnswered(), undefined, "notice.leftOutTranslation", t);
    },
  };
}

// The model at times copies a line's prose exactly and slips on its number alone, so prose that one
// line of the passage alone holds tells its line better than the number does.
function inLineOfProse(
  passage: readonly FileBlock[],
): (piece: PieceTranslated) => ProseTranslation {
  const lines = new Map(
    passage.flatMap(({ id, text }) => text.split("\n").map((line, at) => [id + at, line] as const)),
  );
  return (piece) => {
    if (lines.get(piece.lineNumber)?.includes(piece.prose)) return piece;
    const [only, another] = [...lines].filter(([, line]) => line.includes(piece.prose));
    return only === undefined || another !== undefined
      ? piece
      : { ...piece, lineNumber: only[0], isMisnumbered: true };
  };
}

type Placed = {
  id: number;
  endId: number;
  pieces: number;
  hasTranslation: boolean;
  shown: string;
  isWhole: boolean;
};

function placedIn(
  { id, text }: FileBlock,
  pieces: readonly ProseTranslation[],
  before: readonly ProseTranslation[],
  fits: FitsLine | undefined,
): Placed {
  const endId = id + text.split("\n").length;
  const inRun = (each: readonly ProseTranslation[]) =>
    each
      .filter(({ lineNumber }) => id <= lineNumber && lineNumber < endId)
      .map((piece) => ({ ...piece, lineNumber: piece.lineNumber - id + 1 }));
  const [own, ownBefore] = [inRun(pieces), inRun(before)] as const;
  return {
    id,
    endId,
    pieces: own.length,
    hasTranslation: own.length + ownBefore.length > 0,
    ...withProseTranslated(text, own, { earlier: ownBefore, fits }),
  };
}

/** `cameBefore` as `before` of replyOfBlocks(). */
function replyOfPieces(
  passage: readonly FileBlock[],
  language: PassageAsked["language"],
  fits: FitsLine | undefined,
  t: Words,
  cameBefore?: readonly ProseTranslation[],
): Reply {
  const unreadable = (why: string) => t("notice.badTranslation", why);
  const came: ProseTranslation[] = [];
  const placedByProse = inLineOfProse(passage);
  // The whole prose stands for a part given back, so that the line loses none of it.
  const wholeWhereGivenBack = (piece: ProseTranslation): ProseTranslation => {
    const given = piece.translation.trim();
    return given === "" || !piece.prose.includes(given)
      ? piece
      : { ...piece, translation: piece.prose, isGivenBack: readsAsForeignProse(given, language) };
  };
  // Haiku at times answers a line of code or a value with a blank.
  const leavesNothingOut = ({ prose, translation }: PieceTranslated) =>
    translation.trim() === "" && !readsAsForeignProse(prose, language);
  const placed = () => passage.map((run) => placedIn(run, came, cameBefore ?? [], fits));
  const idsPlaced = (ended: HowEnded) => {
    const runs = placed();
    // A piece whose line lies in no run of the passage tells that the reply counts its lines
    // otherwise than the file, and nothing tells of which run. Nor does anything tell where a
    // piece that can't be read belongs.
    const isEachPlaced = runs.reduce((sum, { pieces }) => sum + pieces, 0) === came.length;
    if (!isEachPlaced || ended === "unreadable") return new Set<number>();
    // The model may have had more to write of the run where a reply broke off.
    const doneBefore = ended === "cut" ? (came.at(-1)?.lineNumber ?? 0) : Infinity;
    return new Set(
      runs.flatMap(({ id, endId, isWhole }) => (isWhole && endId <= doneBefore ? [id] : [])),
    );
  };
  const lacksProse = (line: string, lineNumber: number) => {
    const pieces = came.filter((piece) => piece.lineNumber === lineNumber);
    return pieces.length === 0
      ? readsAsForeignProse(line, language)
      : pieces.some(({ isGivenBack }) => isGivenBack);
  };
  const idsLackingProse = () =>
    new Set(
      passage.flatMap(({ id, text }) =>
        text.split("\n").some((line, at) => lacksProse(line, id + at)) ? [id] : [],
      ),
    );
  return {
    take: (part) => {
      const pieces = readByServer(piecesPartOf, part, unreadable).filter(
        (piece) => !leavesNothingOut(piece),
      );
      came.push(...pieces.map(placedByProse).map(wholeWhereGivenBack));
    },
    shownById: () =>
      new Map(
        placed().flatMap(({ id, hasTranslation, shown }) => (hasTranslation ? [[id, shown]] : [])),
      ),
    end: (ended) => {
      // A line that two replies give nothing for, or give back, is taken as one that stays as
      // written, so that it never goes again.
      const idsToKeep =
        cameBefore === undefined
          ? idsPlaced(ended).difference(idsLackingProse())
          : idsPlaced(ended);
      if (ended !== "whole") return { idsToKeep };
      const replyAgain =
        cameBefore === undefined
          ? (left: readonly FileBlock[]) => replyOfPieces(left, language, fits, t, came)
          : undefined;
      return endingOf(passage, idsToKeep, replyAgain, "notice.unplacedTranslation", t);
    },
  };
}

export function replyTo(
  { form, fits }: Pick<FileProse, "form" | "fits">,
  language: PassageAsked["language"],
  passage: readonly FileBlock[],
  t: Words,
): Reply {
  return form === "source"
    ? replyOfPieces(passage, language, fits, t)
    : replyOfBlocks(passage, language, t);
}
