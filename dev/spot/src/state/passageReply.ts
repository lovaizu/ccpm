// What a passage's translation gives the page as it comes: how each block of the passage shows, and
// once the reply has ended, which of them the browser may keep and which the reply left out.
import type { PassageAsked } from "../../../../plugins/spot/server/passage";
import {
  blocksPartOf,
  piecesPartOf,
  type PieceTranslated,
} from "../../../../plugins/spot/server/translationReply";
import { readByServer } from "../api/server";
import { t } from "../i18n/language";
import { type FileBlock, translationIn } from "./passages";
import { type ProseTranslation, withProseTranslated } from "./proseInPlace";
import { readsAsForeignProse } from "./untranslatedProse";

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

const unreadable = (why: string): string => t("notice.badTranslation", why);

/** `replyAgain` is undefined for a reply to what was asked again, as nothing goes a third time. */
function endingOf(
  passage: readonly FileBlock[],
  idsToKeep: ReadonlySet<number>,
  replyAgain: ((left: readonly FileBlock[]) => Reply) | undefined,
  lack: "notice.leftOutTranslation" | "notice.unplacedTranslation",
): Ending {
  const left = passage.filter(({ id }) => !idsToKeep.has(id));
  if (left.length === 0) return { idsToKeep };
  return replyAgain === undefined
    ? { idsToKeep, toTell: new Error(t(lack)) }
    : { idsToKeep, again: { blocks: left, reply: replyAgain(left) } };
}

/** `cameBefore` is what may stand of the reply before, where this one is to what it left out. */
function replyOfBlocks(
  passage: readonly FileBlock[],
  cameBefore?: ReadonlyMap<number, string>,
): Reply {
  const came = new Map(cameBefore);
  let lastId: number | undefined;
  const placed = () =>
    passage.flatMap((block) => {
      const translation = translationIn(came, block);
      return translation === undefined ? [] : [{ id: block.id, ...translation }];
    });
  const idsWhole = () => new Set(placed().flatMap(({ id, isWhole }) => (isWhole ? [id] : [])));
  return {
    take: (part) => {
      for (const { id, text } of readByServer(blocksPartOf, part, unreadable)) {
        lastId = id;
        if (text.trim() !== "") came.set(id, text);
      }
    },
    shownById: () => new Map(placed().map(({ id, shown }) => [id, shown])),
    end: (ended) => {
      if (ended !== "whole") return { idsToKeep: idsWhole() };
      // A model that stops before the passage's end at times closes the reply's shape in the middle
      // of a block, which then reads as whole.
      if (lastId !== undefined && idsWhole().size < passage.length) came.delete(lastId);
      const replyAgain =
        cameBefore === undefined
          ? (left: readonly FileBlock[]) => replyOfBlocks(left, came)
          : undefined;
      return endingOf(passage, idsWhole(), replyAgain, "notice.leftOutTranslation");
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
    ...withProseTranslated(text, own, ownBefore),
  };
}

/** `cameBefore` as replyOfBlocks() takes it. */
function replyOfPieces(
  passage: readonly FileBlock[],
  language: PassageAsked["language"],
  cameBefore?: readonly ProseTranslation[],
): Reply {
  const came: ProseTranslation[] = [];
  const placedByProse = inLineOfProse(passage);
  const placed = () => passage.map((run) => placedIn(run, came, cameBefore ?? []));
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
  const idsLackingProse = () => {
    const linesCame = new Set(came.map(({ lineNumber }) => lineNumber));
    return new Set(
      passage.flatMap(({ id, text }) =>
        text
          .split("\n")
          .some((line, at) => !linesCame.has(id + at) && readsAsForeignProse(line, language))
          ? [id]
          : [],
      ),
    );
  };
  return {
    take: (part) => {
      came.push(...readByServer(piecesPartOf, part, unreadable).map(placedByProse));
    },
    shownById: () =>
      new Map(
        placed().flatMap(({ id, hasTranslation, shown }) => (hasTranslation ? [[id, shown]] : [])),
      ),
    end: (ended) => {
      // A line that two replies give nothing for is taken as code, so that it never goes again.
      const idsToKeep =
        cameBefore === undefined
          ? idsPlaced(ended).difference(idsLackingProse())
          : idsPlaced(ended);
      if (ended !== "whole") return { idsToKeep };
      const replyAgain =
        cameBefore === undefined
          ? (left: readonly FileBlock[]) => replyOfPieces(left, language, came)
          : undefined;
      return endingOf(passage, idsToKeep, replyAgain, "notice.unplacedTranslation");
    },
  };
}

export function replyTo(
  { form, language }: Pick<PassageAsked, "form" | "language">,
  passage: readonly FileBlock[],
): Reply {
  return form === "source" ? replyOfPieces(passage, language) : replyOfBlocks(passage);
}
