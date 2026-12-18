// Which notices wait for the notice agent and when they go: one word at a time, in the order they came.
import type { AgentTurn, Notice } from "./kinds";
import type { Scripts } from "./scripts";

/** Where the notice agent's session could not be started or woken, with the ids of every notice
 * that the failure leaves with no agent: those held, and those sent before. */
export type Given = { isGiven: true } | { isGiven: false; why: string; leftIds: string[] };

/** What a turn that ended left: the ids sent into it, and whether its session is gone. */
export type Ended = { sentIds: string[]; isGone: boolean; said: string };

export type Handover = {
  /** Holds the notice for the next word. Nothing is sent here. */
  give: (notice: Notice) => void;
  /** Holds notices that an agent's turn left open after they were sent, and marks each retried. */
  retry: (notices: Notice[]) => void;
  /** Gives what is held as one word, only where `turn` says no turn runs; else nothing. */
  flush: (turn: AgentTurn) => Promise<Given>;
  /** The end that `turn` shows, once for each end, or undefined where none is new. */
  endedOf: (turn: AgentTurn) => Ended | undefined;
  /** The ids retried, which stay until the notice is settled, so that none is retried twice. */
  retriedIds: () => string[];
  /** True while a notice is held or sent and its turn has not ended. */
  isBusy: () => boolean;
};

export function handoverOf(scripts: Pick<Scripts, "agentGive">): Handover {
  let held: Notice[] = [];
  let sent: string[] = [];
  let metEnds = 0;
  const retried = new Set<string>();

  function endOf(turn: AgentTurn, isGone: boolean): Ended {
    const ended = { sentIds: sent, isGone, said: turn.said };
    sent = [];
    return ended;
  }

  return {
    give: (notice) => void held.push(notice),
    retry: (notices) => {
      for (const notice of notices) retried.add(notice.id);
      held.push(...notices);
    },
    flush: async (turn) => {
      if (held.length === 0 || turn.state === "running") return { isGiven: true };
      const batch = held;
      held = [];
      try {
        await scripts.agentGive(batch.map((notice) => notice.line));
      } catch (error) {
        const leftIds = [...sent, ...batch.map((notice) => notice.id)];
        sent = [];
        return {
          isGiven: false,
          why: error instanceof Error ? error.message : String(error),
          leftIds,
        };
      }
      sent.push(...batch.map((notice) => notice.id));
      return { isGiven: true };
    },
    endedOf: (turn) => {
      if (turn.state === "gone") return sent.length === 0 ? undefined : endOf(turn, true);
      if (turn.ends <= metEnds) return undefined;
      metEnds = turn.ends;
      return endOf(turn, false);
    },
    retriedIds: () => [...retried],
    isBusy: () => held.length > 0 || sent.length > 0,
  };
}
