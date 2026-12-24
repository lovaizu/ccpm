// What a passage's translation gives the page as it comes: how each block of the passage shows, and
// which of them the browser may keep once the reply has ended.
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

/** `unreadable` where a part of the reply broke its shape, and `cut` where it broke off. */
export type HowEnded = "whole" | "unreadable" | "cut";

export type Reply = {
  take: (part: unknown) => void;
  shownById: () => ReadonlyMap<number, string>;
  /** The others go to the model again on a page opened anew. */
  idsToKeep: (ended: HowEnded) => ReadonlySet<number>;
  /** What to tell the user where a reply that ended whole leaves a part of the passage as written. */
  lack: () => Error | undefined;
};

const unreadable = (why: string): string => t("notice.badTranslation", why);

function replyOfBlocks(passage: readonly FileBlock[]): Reply {
  const came = new Map<number, string>();
  const placed = () =>
    passage.flatMap((block) => {
      const translation = translationIn(came, block);
      return translation === undefined ? [] : [{ id: block.id, ...translation }];
    });
  const idsWhole = () => new Set(placed().flatMap(({ id, isWhole }) => (isWhole ? [id] : [])));
  return {
    take: (part) => {
      for (const { id, text } of readByServer(blocksPartOf, part, unreadable)) {
        if (text.trim() !== "") came.set(id, text);
      }
    },
    shownById: () => new Map(placed().map(({ id, shown }) => [id, shown])),
    idsToKeep: idsWhole,
    lack: () =>
      idsWhole().size < passage.length ? new Error(t("notice.leftOutTranslation")) : undefined,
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

type Placed = { id: number; endId: number; pieces: number; shown: string; isWhole: boolean };

function placedIn({ id, text }: FileBlock, pieces: readonly ProseTranslation[]): Placed {
  const endId = id + text.split("\n").length;
  const own = pieces.filter(({ lineNumber }) => id <= lineNumber && lineNumber < endId);
  const inRun = own.map((piece) => ({ ...piece, lineNumber: piece.lineNumber - id + 1 }));
  return { id, endId, pieces: own.length, ...withProseTranslated(text, inRun) };
}

function replyOfPieces(passage: readonly FileBlock[]): Reply {
  const came: ProseTranslation[] = [];
  const placedByProse = inLineOfProse(passage);
  const placed = () => passage.map((run) => placedIn(run, came));
  const idsToKeep = (ended: HowEnded) => {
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
  return {
    take: (part) => {
      came.push(...readByServer(piecesPartOf, part, unreadable).map(placedByProse));
    },
    shownById: () =>
      new Map(placed().flatMap(({ id, pieces, shown }) => (pieces === 0 ? [] : [[id, shown]]))),
    idsToKeep,
    lack: () =>
      idsToKeep("whole").size < passage.length
        ? new Error(t("notice.unplacedTranslation"))
        : undefined,
  };
}

export function replyTo(form: PassageAsked["form"], passage: readonly FileBlock[]): Reply {
  return form === "source" ? replyOfPieces(passage) : replyOfBlocks(passage);
}
