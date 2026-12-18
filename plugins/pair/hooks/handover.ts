// Which notices reach the notice agent, and how: one agent at a time, in the order they came.
import type { Engine, Notice } from "./kinds";
import { NOTICE_AGENT, taskOf } from "./notice-agent";

/** Where the agent could not be started or the notice not sent, with the ids of every notice
 * that the failure leaves with no agent: the one given, those held, and those sent before. */
export type Given = { isGiven: true } | { isGiven: false; why: string; leftIds: string[] };

export type Handover = {
  give: (notice: Notice) => Promise<Given>;
  /** Gives notices that an agent that ended left open after they were sent to a new agent, once. */
  retry: (notices: Notice[]) => Promise<Given>;
  sentIds: () => string[];
  /** The ids retried, which stay until the notice is settled, so that none is retried twice. */
  retriedIds: () => string[];
  ended: () => void;
  isBusy: () => boolean;
};

export function handoverOf($: Engine): Handover {
  let agentId: string | undefined;
  let isPumping = false;
  let held: Notice[] = [];
  let sent: string[] = [];
  const retried = new Set<string>();

  async function sendOne(batch: Notice[]): Promise<void> {
    if (agentId === undefined) {
      const spawned = await $.agent.spawn({
        subagentType: NOTICE_AGENT,
        prompt: taskOf(batch),
        description: "pair's notice agent",
      });
      if (spawned.agentId === undefined) {
        throw new Error(`the notice agent didn't start: ${spawned.deny}`);
      }
      agentId = spawned.agentId;
    } else {
      for (const notice of batch) {
        await $.session.send({ to: { agentId }, text: notice.line });
      }
    }
    sent.push(...batch.map((notice) => notice.id));
  }

  // The notice that opens the pump takes whatever comes while it sends, so that sends go one at a
  // time and in order.
  async function pump(first: Notice[]): Promise<Given> {
    isPumping = true;
    held = [...first];
    try {
      while (held.length > 0) {
        const batch = agentId === undefined ? held.splice(0, held.length) : held.splice(0, 1);
        try {
          await sendOne(batch);
        } catch (error) {
          const leftIds = [...sent, ...batch.map((n) => n.id), ...held.map((n) => n.id)];
          agentId = undefined;
          sent = [];
          held = [];
          return {
            isGiven: false,
            why: error instanceof Error ? error.message : String(error),
            leftIds,
          };
        }
      }
      return { isGiven: true };
    } finally {
      isPumping = false;
    }
  }

  function take(notices: Notice[]): Promise<Given> {
    if (!isPumping) return pump(notices);
    held.push(...notices);
    return Promise.resolve({ isGiven: true });
  }

  return {
    give: (notice) => take([notice]),
    retry: (notices) => {
      for (const notice of notices) retried.add(notice.id);
      return take(notices);
    },
    sentIds: () => [...sent],
    retriedIds: () => [...retried],
    ended: () => {
      agentId = undefined;
      sent = [];
    },
    isBusy: () => agentId !== undefined || isPumping,
  };
}
