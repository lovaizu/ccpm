// When the next point shows to the user, and that its line reaches the model once: one point at a
// time, only while no turn runs. The user reads the point whole in the conversation, as a system row
// of the mod's that the model never reads, and the orchestrator reads its own line.
import type { Engine, Point } from "./kinds";
import type { Scripts } from "./scripts";
import type { Words } from "./words";
import { wordsOf } from "./words";

// A key is written at the call that uses it, as the engine reads it there.
const IS_TURN_RUNNING = { plugin: "pair", key: "isTurnRunning" } as const;
const SHOWN_POINT = { plugin: "pair", key: "shownPointId" } as const;

export type Points = {
  poll: (again: boolean) => Promise<Point | undefined>;
  turnStarted: () => Promise<void>;
  turnEnded: () => Promise<Point | undefined>;
};

export function orchestratorLineOf(point: Point): string {
  const where =
    point.piece === null
      ? "This point holds no piece: no word is given to a session, and the user only acknowledges it."
      : `Piece: ${point.piece.repository} ${point.piece.branch}`;
  const said = point.said.map((each, index) => `Said ${index + 1}:\n${each}`);
  return [`Point ${point.id} is open for the user.`, where, "The point:", point.text, ...said].join(
    "\n",
  );
}

/** What the user reads of a point: its text whole, then each text the piece said in that turn, in order. */
export function rowTextOf(point: Point, words: Words): string {
  return [point.text, ...(point.said.length === 0 ? [] : [words.said, ...point.said])].join("\n");
}

export function pointsOf($: Engine, scripts: Scripts): Points {
  let isPolling = false;
  let isRefused = false;

  async function show(point: Point): Promise<boolean> {
    const appended = await $.session.append({
      message: { type: "user", content: [{ type: "text", text: orchestratorLineOf(point) }] },
    });
    if (appended.deny !== undefined) return false;
    await $.session.append({
      message: {
        type: "system",
        name: "pair.point",
        content: [{ type: "text", text: rowTextOf(point, await wordsOf($)) }],
      },
    });
    await $.state.set(SHOWN_POINT, point.id, { lasts: "transcript" });
    return true;
  }

  async function poll(again: boolean): Promise<Point | undefined> {
    if (isPolling || (await $.state.get(IS_TURN_RUNNING)).value === true) return undefined;
    isPolling = true;
    try {
      const point = await scripts.nextPoint(again || isRefused);
      if (point === undefined || (await $.state.get(SHOWN_POINT)).value === point.id) {
        return undefined;
      }
      isRefused = !(await show(point));
      return isRefused ? undefined : point;
    } finally {
      isPolling = false;
    }
  }

  return {
    poll,
    turnStarted: async () => void (await $.state.set(IS_TURN_RUNNING, true)),
    turnEnded: async () => {
      await $.state.set(IS_TURN_RUNNING, false);
      return poll(false);
    },
  };
}
