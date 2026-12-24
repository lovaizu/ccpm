// What the reply to a passage gives the page: how each block of the passage shows, and which of them
// came whole.
import {
  blocksTranslatedOf,
  type Name,
  type PassageAsked,
  piecesTranslatedOf,
} from "../../../../plugins/spot/server/passage";
import { readByServer } from "../api/server";
import { t } from "../i18n/language";
import { type FileBlock, translationIn } from "./passages";
import { withProseTranslated } from "./proseInPlace";

export type Came = {
  names: readonly Name[];
  shownById: ReadonlyMap<number, string>;
  /** The browser keeps these alone, as the others go again on a page opened anew. */
  wholeIds: ReadonlySet<number>;
  /** What to tell the user where a part of the passage stays as written. */
  lack?: string;
};

function cameAsBlocks(result: unknown, passage: readonly FileBlock[]): Came {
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
  return {
    names,
    shownById,
    wholeIds: new Set(shownById.keys()),
    ...(shownById.size < passage.length && { lack: t("notice.leftOutTranslation") }),
  };
}

// A piece whose line lies in no run of the passage tells that the reply counts its lines otherwise
// than the file, and nothing tells of which run, so none of them came whole.
function cameAsPieces(result: unknown, passage: readonly FileBlock[]): Came {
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
  return {
    names,
    shownById: new Map(placed.map(({ id, shown }) => [id, shown])),
    wholeIds,
    ...(wholeIds.size < passage.length && { lack: t("notice.unplacedTranslation") }),
  };
}

export function cameOf(
  form: PassageAsked["form"],
  result: unknown,
  passage: readonly FileBlock[],
): Came {
  return form === "source" ? cameAsPieces(result, passage) : cameAsBlocks(result, passage);
}
