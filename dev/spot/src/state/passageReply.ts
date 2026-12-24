// What a passage's translation gives the page as it comes: how each block of the passage shows, and
// which of them the browser may keep once the reply has ended.
import {
  blocksPartOf,
  type PassageAsked,
  piecesPartOf,
  type PieceTranslated,
} from "../../../../plugins/spot/server/passage";
import { readByServer } from "../api/server";
import { t } from "../i18n/language";
import { type FileBlock, translationIn } from "./passages";
import { withProseTranslated } from "./proseInPlace";

/** `unreadable` where a part of the reply broke its shape, and `cut` where it broke off. */
export type HowEnded = "whole" | "unreadable" | "cut";

export type Reply = {
  take: (part: unknown) => void;
  /** Left out for each block of which nothing came. */
  shownById: () => ReadonlyMap<number, string>;
  /** The others go to the model again on a page opened anew. */
  idsToKeep: (ended: HowEnded) => ReadonlySet<number>;
  /** What to tell the user where a reply that ended whole leaves a part of the passage as written. */
  lack: () => string;
};

const unreadable = (why: string): string => t("notice.badTranslation", why);

function replyOfBlocks(passage: readonly FileBlock[]): Reply {
  const came = new Map<number, string>();
  const placed = () =>
    passage.flatMap((block) => {
      const translation = translationIn(came, block);
      return translation === undefined ? [] : [{ id: block.id, ...translation }];
    });
  return {
    take: (part) => {
      for (const { id, text } of readByServer(blocksPartOf, part, unreadable)) {
        if (text.trim() !== "") came.set(id, text);
      }
    },
    shownById: () => new Map(placed().map(({ id, shown }) => [id, shown])),
    idsToKeep: () => new Set(placed().flatMap(({ id, isWhole }) => (isWhole ? [id] : []))),
    lack: () => t("notice.leftOutTranslation"),
  };
}

type Placed = { id: number; endId: number; pieces: number; shown: string; isWhole: boolean };

function placedIn({ id, text }: FileBlock, pieces: readonly PieceTranslated[]): Placed {
  const endId = id + text.split("\n").length;
  const own = pieces.filter(({ lineNumber }) => id <= lineNumber && lineNumber < endId);
  const inRun = own.map((piece) => ({ ...piece, lineNumber: piece.lineNumber - id + 1 }));
  return { id, endId, pieces: own.length, ...withProseTranslated(text, inRun) };
}

function replyOfPieces(passage: readonly FileBlock[]): Reply {
  const came: PieceTranslated[] = [];
  const placed = () => passage.map((run) => placedIn(run, came));
  return {
    take: (part) => {
      came.push(...readByServer(piecesPartOf, part, unreadable));
    },
    shownById: () =>
      new Map(placed().flatMap(({ id, pieces, shown }) => (pieces === 0 ? [] : [[id, shown]]))),
    idsToKeep: (ended) => {
      const runs = placed();
      // A piece whose line lies in no run of the passage tells that the reply counts its lines
      // otherwise than the file, and nothing tells of which run. Nor does anything tell where a
      // piece that can't be read belongs.
      const isEachPlaced = runs.reduce((sum, { pieces }) => sum + pieces, 0) === came.length;
      if (!isEachPlaced || ended === "unreadable") return new Set();
      // The model may have had more to write of the run where a reply broke off.
      const doneBefore = ended === "cut" ? (came.at(-1)?.lineNumber ?? 0) : Infinity;
      return new Set(
        runs.flatMap(({ id, endId, isWhole }) => (isWhole && endId <= doneBefore ? [id] : [])),
      );
    },
    lack: () => t("notice.unplacedTranslation"),
  };
}

export function replyTo(form: PassageAsked["form"], passage: readonly FileBlock[]): Reply {
  return form === "source" ? replyOfPieces(passage) : replyOfBlocks(passage);
}
