// The order in which a thread's messages show: each in the order it came, so that the newest shows
// at the bottom.
import type { Exchange, Thread } from "../../state/feedback";

/**
 * A message of a thread: a comment or reply, with its handoff and how its work ended where each
 * shows with it, as `handoff` and `ending` say; or a handoff or an ending that came after a later
 * message, apart from its comment or reply.
 */
export type Message =
  | { kind: "comment"; exchange: Exchange; handoff: boolean; ending: boolean }
  | { kind: "handoff" | "ending"; exchange: Exchange };

type Apart = { kind: "handoff" | "ending"; exchange: Exchange; after: string; nth: number };

function apartOf(exchanges: Exchange[]): Apart[] {
  return exchanges
    .flatMap((exchange): Apart[] => [
      ...(exchange.handoff !== undefined && exchange.handoffAt !== undefined
        ? [{ kind: "handoff" as const, exchange, ...exchange.handoffAt }]
        : []),
      ...(exchange.endingAt !== undefined
        ? [{ kind: "ending" as const, exchange, ...exchange.endingAt }]
        : []),
    ])
    .sort((one, other) => one.nth - other.nth);
}

/**
 * Gives the messages of `thread` in the order they came: each comment and reply in the order sent,
 * each followed by the handoffs and endings that came after it and before the next, in the order
 * they came. A handoff or an ending below a comment or reply that the thread no longer holds goes
 * last, so that none is lost.
 */
export function messagesOf(thread: Thread): Message[] {
  const apart = apartOf(thread.exchanges);
  const below = (id: string) => apart.filter((each) => each.after === id);
  const ids = new Set(thread.exchanges.map((exchange) => exchange.id));
  const shown = (each: Apart): Message => ({ kind: each.kind, exchange: each.exchange });
  return [
    ...thread.exchanges.flatMap((exchange): Message[] => [
      {
        kind: "comment",
        exchange,
        handoff: exchange.handoffAt === undefined,
        ending: exchange.endingAt === undefined,
      },
      ...below(exchange.id).map(shown),
    ]),
    ...apart.filter((each) => !ids.has(each.after)).map(shown),
  ];
}
