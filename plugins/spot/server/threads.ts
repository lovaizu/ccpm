// Which threads of feedback the page shows, which of them the review keeps, and where what's in them
// stands.
import * as v from "../packages/valibot.js";
import type { ServerEvents } from "./events";
import { JsonObject, parsed, Text, Words, WrongMessage } from "./message";
import type { Decision, PermissionRequest } from "./permission";
import type { Command } from "./relay";
import {
  isUnfinished,
  isWorking,
  linesIn,
  onDiffIn,
  STATES,
  type Ending,
  type Exchange,
  type Said,
  type State,
  type Thread,
} from "./thread";

type Tell = <E extends "thread" | "resolved">(event: E, data: ServerEvents[E]) => void;

/** A command of the page, apart from its id. */
type Asked = { command: string; params: Record<string, unknown> };

const LEFT_BY_LAST_RUN = "spot's server stopped before the work ended.";

const COMMENT = 'a comment\'s "comment" must be the text that the user wrote';

const Comment = JsonObject({ comment: Words(COMMENT) }, COMMENT);

function commentOf(params: Record<string, unknown>): string {
  return parsed(Comment, params).comment;
}

const PATH =
  "a comment's \"path\" must be the path of a file from the repository's top, or left out for a question on no file";

const Place = JsonObject({ path: v.optional(Text(PATH)) });

const REPLY = 'a reply\'s "thread" must be the id of a thread on the page';

const AGAIN =
  'a command to send again must name by its "exchange" the id of a comment or reply on the page whose work failed or was stopped';

// The parameters that the mod's hooks/commands.ts names the place by.
function placeOf(thread: Thread): Record<string, unknown> {
  return {
    ...(thread.path !== undefined && { path: thread.path }),
    ...(thread.diff !== undefined && { diff: thread.diff }),
    ...thread.lines,
  };
}

// The first comment or reply of a thread starts its worker, and each after goes to that worker,
// which the mod finds by the thread's id.
function askedOf(thread: Thread, exchange: Exchange): Asked {
  const { comment } = exchange;
  if (exchange === thread.exchanges[0]) {
    return { command: "comment", params: { ...placeOf(thread), comment } };
  }
  return { command: "reply", params: { ...placeOf(thread), thread: thread.id, comment } };
}

function waiting(id: string, comment: string): Exchange {
  return { id, comment, state: "waiting" };
}

/**
 * The threads of the review, in the order they opened, each told to the pages as it changes while
 * the page shows it.
 */
export class Threads {
  #threads = new Map<string, Thread>();
  #sentAgain = new Set<string>();
  #tell: Tell;

  // No card that the last run left open reaches this run, nor does work that it left under way,
  // unless the mod still runs that work and tells this run how it goes on.
  constructor(kept: Thread[], working: readonly string[], tell: Tell) {
    for (const thread of kept) {
      for (const exchange of thread.exchanges) {
        if (isWorking(exchange) && !working.includes(exchange.id)) {
          Object.assign(exchange, { state: "done", failed: LEFT_BY_LAST_RUN });
        }
        for (const permission of exchange.permissions ?? []) permission.ended = true;
      }
      this.#threads.set(thread.id, thread);
    }
    this.#tell = tell;
  }

  /** The threads that the page shows. */
  all(): Thread[] {
    return this.review().filter((thread) => thread.resolved !== true);
  }

  review(): Thread[] {
    return [...this.#threads.values()];
  }

  // A resolved thread is the review's alone, so no change reaches it, nor the page through it.
  #shown(id: string): Thread | undefined {
    const thread = this.#threads.get(id);
    return thread?.resolved === true ? undefined : thread;
  }

  take(id: string, asked: Asked): Asked {
    if (asked.command === "comment") return this.#open(id, asked.params);
    if (asked.command === "reply") return this.#reply(id, asked.params);
    return asked;
  }

  #open(id: string, params: Record<string, unknown>): Asked {
    const { path } = parsed(Place, params);
    const lines = linesIn(params);
    if (path === undefined && lines !== undefined) {
      throw new WrongMessage('a comment on lines must name their file by its "path"');
    }
    const diff = onDiffIn(params, lines);
    if (path === undefined && diff) {
      throw new WrongMessage(
        'a comment on the pull request\'s diff must name its file by its "path"',
      );
    }
    const exchange = waiting(id, commentOf(params));
    const thread: Thread = {
      id,
      ...(path !== undefined && { path }),
      ...(diff && { diff }),
      ...(lines && { lines }),
      exchanges: [exchange],
    };
    this.#threads.set(id, thread);
    this.#tell("thread", thread);
    return askedOf(thread, exchange);
  }

  #reply(id: string, params: Record<string, unknown>): Asked {
    const named = parsed(JsonObject({ thread: v.string(REPLY) }, REPLY), params);
    const thread = this.#shown(named.thread);
    if (thread === undefined) throw new WrongMessage(REPLY);
    const exchange = waiting(id, commentOf(params));
    thread.exchanges.push(exchange);
    this.#tell("thread", thread);
    return askedOf(thread, exchange);
  }

  sendAgain(params: Record<string, unknown>): Command {
    const named = parsed(JsonObject({ exchange: v.string(AGAIN) }, AGAIN), params);
    const held = this.#exchange(named.exchange);
    if (held === undefined || !isUnfinished(held.exchange)) throw new WrongMessage(AGAIN);
    const { thread, exchange } = held;
    const again = waiting(exchange.id, exchange.comment);
    thread.exchanges[thread.exchanges.indexOf(exchange)] = again;
    this.#sentAgain.add(again.id);
    this.#tell("thread", thread);
    return { id: again.id, ...askedOf(thread, again) };
  }

  #exchange(id: string): { thread: Thread; exchange: Exchange } | undefined {
    for (const thread of this.all()) {
      const exchange = thread.exchanges.find((each) => each.id === id);
      if (exchange !== undefined) return { thread, exchange };
    }
    return undefined;
  }

  #change(id: string, change: (exchange: Exchange) => boolean): void {
    const held = this.#exchange(id);
    if (held !== undefined && change(held.exchange)) this.#tell("thread", held.thread);
  }

  // Never moves back, as the mod's word of a later step may come first.
  advance(id: string, state: State): void {
    this.#change(id, (exchange) => {
      if (STATES.indexOf(state) <= STATES.indexOf(exchange.state)) return false;
      exchange.state = state;
      return true;
    });
  }

  say(id: string, said: Said): void {
    this.#change(id, (exchange) => {
      exchange.messages = [...(exchange.messages ?? []), { id: crypto.randomUUID(), ...said }];
      return true;
    });
  }

  end(id: string, ending: Ending): void {
    this.#sentAgain.delete(id);
    this.#change(id, (exchange) => {
      Object.assign(exchange, { state: "done" }, ending);
      return true;
    });
  }

  requestPermission(id: string, asked: PermissionRequest): boolean {
    const held = this.#exchange(id);
    if (held === undefined) return false;
    const { exchange, thread } = held;
    const after = exchange.messages?.length ?? 0;
    exchange.permissions = [...(exchange.permissions ?? []), { ...asked, after }];
    this.#tell("thread", thread);
    return true;
  }

  endPermission(id: string, request: string, decision: Decision | undefined): boolean {
    const held = this.#exchange(id);
    const open = held?.exchange.permissions?.find(
      (each) => each.request === request && each.ended !== true,
    );
    if (held === undefined || open === undefined) return false;
    open.ended = true;
    if (decision !== undefined) open.decision = decision;
    this.#tell("thread", held.thread);
    return true;
  }

  /**
   * A comment or reply that the page sent again stays in its thread, as the thread held it before.
   */
  withdraw(id: string, why: string): void {
    if (this.#sentAgain.has(id)) {
      this.end(id, { failed: why });
      return;
    }
    const thread = this.#exchange(id)?.thread;
    if (thread === undefined) return;
    // A comment that never reached the session leaves the review too, as no worker heard it.
    if (thread.id === id) {
      this.#threads.delete(id);
      this.#tell("resolved", { id });
      return;
    }
    thread.exchanges = thread.exchanges.filter((exchange) => exchange.id !== id);
    this.#tell("thread", thread);
  }

  working(id: string): string[] | undefined {
    return this.#shown(id)
      ?.exchanges.filter(isWorking)
      .map((exchange) => exchange.id);
  }

  openPermissions(id: string): Array<{ id: string; request: string }> {
    return (this.#shown(id)?.exchanges ?? []).flatMap((exchange) =>
      (exchange.permissions ?? [])
        .filter((permission) => permission.ended !== true)
        .map(({ request }) => ({ id: exchange.id, request })),
    );
  }

  resolve(id: string): boolean {
    const thread = this.#shown(id);
    if (thread === undefined) return false;
    thread.resolved = true;
    this.#tell("resolved", { id });
    return true;
  }
}
