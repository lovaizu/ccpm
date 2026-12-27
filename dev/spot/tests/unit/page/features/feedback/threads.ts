import type { Thread } from "../../../../../../../plugins/spot/contract/thread";

export function askedOn(line: number, id: string, comment: string): Thread {
  return {
    id,
    path: "README.md",
    lines: { start: line, end: line },
    exchanges: [{ id, comment, state: "doing" }],
  };
}

export function toldMore(thread: Thread, id: string, text: string): Thread {
  return {
    ...thread,
    exchanges: thread.exchanges.map((exchange) => ({
      ...exchange,
      messages: [...(exchange.messages ?? []), { id, text }],
    })),
  };
}

export function answered(thread: Thread, text: string, message = `${thread.id}-m1`): Thread {
  return {
    ...thread,
    exchanges: thread.exchanges.map((exchange) => ({
      ...exchange,
      state: "done",
      messages: [{ id: message, text }],
    })),
  };
}

/** An answered comment on the first line, with a reply still being done. */
export const REPLIED: Thread = {
  id: "t1",
  path: "README.md",
  lines: { start: 1, end: 1 },
  exchanges: [
    { id: "t1", comment: "Why?", state: "done", messages: [{ id: "m1", text: "Because." }] },
    { id: "r1", comment: "And?", state: "doing" },
  ],
};
