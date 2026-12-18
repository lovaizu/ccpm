// When the next point shows to the user, and how: one at a time, only while no turn runs, as a row of
// its own and as a line that only the orchestrator reads.
import type { Engine, Point } from "./kinds";
import type { Scripts } from "./scripts";

// A row's name is written at the call that appends it, as the engine reads it there.
export const POINT_ROW = "pair.point";
const IS_TURN_RUNNING = { plugin: "pair", key: "isTurnRunning" } as const;

export type Points = {
  /** The idle timer's and the start's ask. `again` is true at the first poll after the mod starts. Where a
   * main turn runs it asks nothing, and where the conversation already holds the point's row it
   * appends nothing and resolves undefined. */
  poll: (again: boolean) => Promise<Point | undefined>;
  turnStarted: () => Promise<void>;
  /** Clears the flag of a running turn, then polls once. */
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

export function pointsOf($: Engine, scripts: Scripts): Points {
  let isPolling = false;
  let isRefused = false;

  async function isShown(point: Point): Promise<boolean> {
    const rows = await $.session.messages({ name: POINT_ROW });
    if ("deny" in rows)
      throw new Error(`pairbell couldn't read the conversation's rows: ${rows.deny}`);
    return rows.some((row) => {
      const data: unknown = row.data;
      return typeof data === "object" && data !== null && "id" in data && data.id === point.id;
    });
  }

  async function show(point: Point): Promise<boolean> {
    const first = await $.session.append({
      message: {
        type: "system",
        name: "pair.point",
        data: point,
        content: [{ type: "text", text: point.text }],
      },
    });
    if (first.deny !== undefined) return false;
    await $.session.append({
      message: {
        type: "user",
        content: [{ type: "text", text: orchestratorLineOf(point) }],
      },
    });
    return true;
  }

  async function poll(again: boolean): Promise<Point | undefined> {
    if (isPolling || (await $.state.get(IS_TURN_RUNNING)).value === true) return undefined;
    isPolling = true;
    try {
      const point = await scripts.nextPoint(again || isRefused);
      if (point === undefined || (await isShown(point))) return undefined;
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
