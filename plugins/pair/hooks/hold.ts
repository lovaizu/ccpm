// Which turn may not end while a point is open, and what lets it end.
import type { Engine, Point } from "./kinds";
import type { Scripts } from "./scripts";
import { NOT_ANSWER } from "./tool-names";

const HELD_POINT_ID = { plugin: "pair", key: "heldPointId" } as const;
const IS_NOT_ANSWERED = { plugin: "pair", key: "isNotAnswered" } as const;

export type MayEnd = { mayEnd: true } | { mayEnd: false; why: string };

export type Hold = {
  /** At a main turn's start: keeps the id of the point that is open, if one is. */
  begin: () => Promise<void>;
  /** The model's word that the send isn't the answer; lets this turn end. */
  notAnswer: () => Promise<void>;
  /** Says whether the turn may end: the held point is closed, or `notAnswer` was said, or none was held. */
  mayEnd: () => Promise<MayEnd>;
  /** At the turn's end: drops what the turn held. */
  finish: () => Promise<void>;
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function holdOf($: Engine, scripts: Scripts): Hold {
  const sessions = `python3 ${$.plugin.root}/domain/scripts/sessions`;
  const points = `python3 ${$.plugin.root}/domain/scripts/points`;

  function whyOf(point: Point): string {
    const answer =
      point.piece === null
        ? `The point holds no piece: once the user has acknowledged it, close it with "${points} close ${point.id}".`
        : `Give the user's answer to its piece with "${sessions} session say ${point.piece.repository} ${point.piece.branch} --answers ${point.id}" and the answer on its standard input.`;
    return `Point ${point.id} is still open for the user, and no turn ends while it is. ${answer} If the user's last send isn't the answer to it, call ${NOT_ANSWER}, and answer the user.`;
  }

  async function trouble(error: unknown): Promise<void> {
    await scripts.raiseTrouble(
      `pairbell couldn't tell whether a point is open: ${messageOf(error)}`,
    );
  }

  return {
    begin: async () => {
      await $.state.set(IS_NOT_ANSWERED, false);
      try {
        const open = await scripts.openPoint();
        await $.state.set(HELD_POINT_ID, open === undefined ? "" : open.id);
      } catch (error) {
        await $.state.set(HELD_POINT_ID, "");
        await trouble(error);
      }
    },
    notAnswer: async () => void (await $.state.set(IS_NOT_ANSWERED, true)),
    mayEnd: async () => {
      const held = (await $.state.get(HELD_POINT_ID)).value ?? "";
      if (held === "" || (await $.state.get(IS_NOT_ANSWERED)).value === true) {
        return { mayEnd: true };
      }
      try {
        const open = await scripts.openPoint();
        return open === undefined || open.id !== held
          ? { mayEnd: true }
          : { mayEnd: false, why: whyOf(open) };
      } catch (error) {
        await trouble(error);
        return { mayEnd: true };
      }
    },
    finish: async () => {
      await $.state.set(HELD_POINT_ID, "");
      await $.state.set(IS_NOT_ANSWERED, false);
    },
  };
}
