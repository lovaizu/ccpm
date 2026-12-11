// The order in which a thread's messages show: each in the order it came, so that the newest shows
// at the bottom.
import type { Exchange, Thread } from "../../state/feedback";

/**
 * A message of a thread: a comment or reply, with the texts said on it before its handoff, its
 * handoff, and how its work ended where each shows with it, as `said`, `handoff` and `ending` say;
 * or a text said before, a handoff, or an ending that came after a later message, apart from its
 * comment or reply, a text said before with its `text` and the `nth` of its place.
 */
export type Message =
  | { kind: "comment"; exchange: Exchange; said: string[]; handoff: boolean; ending: boolean }
  | { kind: "said"; exchange: Exchange; text: string; nth: number }
  | { kind: "handoff" | "ending"; exchange: Exchange };

type Apart =
  | { kind: "said"; exchange: Exchange; text: string; after: string; nth: number }
  | { kind: "handoff" | "ending"; exchange: Exchange; after: string; nth: number };

function apartOf(exchanges: Exchange[]): Apart[] {
  return exchanges
    .flatMap((exchange): Apart[] => [
      ...(exchange.said ?? []).flatMap(({ text, at }) =>
        at !== undefined ? [{ kind: "said" as const, exchange, text, ...at }] : [],
      ),
      ...(exchange.handoff !== undefined && exchange.handoffAt !== undefined
        ? [{ kind: "handoff" as const, exchange, ...exchange.handoffAt }]
        : []),
      ...(exchange.endingAt !== undefined
        ? [{ kind: "ending" as const, exchange, ...exchange.endingAt }]
        : []),
    ])
    .sort((one, other) => one.nth - other.nth);
}

function shown(each: Apart): Message {
  return each.kind === "said"
    ? { kind: "said", exchange: each.exchange, text: each.text, nth: each.nth }
    : { kind: each.kind, exchange: each.exchange };
}

/**
 * Gives the messages of `thread` in the order they came: each comment and reply in the order sent,
 * each followed by the texts said before, handoffs, and endings that came after it and before the
 * next, in the order they came. One below a comment or reply that the thread no longer holds goes
 * last, so that none is lost.
 */
export function messagesOf(thread: Thread): Message[] {
  const apart = apartOf(thread.exchanges);
  const below = (id: string) => apart.filter((each) => each.after === id);
  const ids = new Set(thread.exchanges.map((exchange) => exchange.id));
  return [
    ...thread.exchanges.flatMap((exchange): Message[] => [
      {
        kind: "comment",
        exchange,
        said: (exchange.said ?? []).filter(({ at }) => at === undefined).map(({ text }) => text),
        handoff: exchange.handoffAt === undefined,
        ending: exchange.endingAt === undefined,
      },
      ...below(exchange.id).map(shown),
    ]),
    ...apart.filter((each) => !ids.has(each.after)).map(shown),
  ];
}
