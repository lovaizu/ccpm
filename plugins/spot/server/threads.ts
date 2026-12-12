// Which threads of feedback the page shows, and where what's in them stands, until the user resolves
// the thread.
import { WrongMessage } from "./message";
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

/** A command of the page, without the id that the relay gives it. */
type Asked = { command: string; params: Record<string, unknown> };

const LEFT_BY_LAST_RUN = "spot's server stopped before the work ended.";

function commentOf(params: Record<string, unknown>): string {
  const { comment } = params;
  if (typeof comment !== "string" || comment.trim() === "") {
    throw new WrongMessage('a comment\'s "comment" must be the text that the user wrote');
  }
  return comment.trim();
}

// The parameters that the mod's hooks/commands.ts names the place by, none for a thread on no file.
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

/** The threads that the page shows, each told to the pages as it changes. */
export class Threads {
  #threads = new Map<string, Thread>();
  #sentAgain = new Set<string>();
  #tell: (event: string, data: unknown) => void;

  // Neither the work nor a card that the last run left under way reaches this run.
  constructor(kept: Thread[], tell: (event: string, data: unknown) => void) {
    for (const thread of kept) {
      for (const exchange of thread.exchanges) {
        if (isWorking(exchange)) {
          Object.assign(exchange, { state: "done", failed: LEFT_BY_LAST_RUN });
        }
        for (const permission of exchange.permissions ?? []) permission.ended = true;
      }
      this.#threads.set(thread.id, thread);
    }
    this.#tell = tell;
  }

  /** Gives each thread, in the order they were opened. */
  all(): Thread[] {
    return [...this.#threads.values()];
  }

  take(id: string, asked: Asked): Asked {
    if (asked.command === "comment") return this.#open(id, asked.params);
    if (asked.command === "reply") return this.#reply(id, asked.params);
    return asked;
  }

  #open(id: string, params: Record<string, unknown>): Asked {
    const { path } = params;
    if (path !== undefined && (typeof path !== "string" || path === "")) {
      throw new WrongMessage(
        "a comment's \"path\" must be the path of a file from the repository's top, or left out for a question on no file",
      );
    }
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
    const thread = this.#threads.get(String(params.thread));
    if (thread === undefined) {
      throw new WrongMessage('a reply\'s "thread" must be the id of a thread on the page');
    }
    const exchange = waiting(id, commentOf(params));
    thread.exchanges.push(exchange);
    this.#tell("thread", thread);
    return askedOf(thread, exchange);
  }

  sendAgain(params: Record<string, unknown>): Command {
    const id = params.exchange;
    const held = typeof id === "string" ? this.#exchange(id) : undefined;
    if (held === undefined || !isUnfinished(held.exchange)) {
      throw new WrongMessage(
        'a command to send again must name by its "exchange" the id of a comment or reply on the page whose work failed or was stopped',
      );
    }
    const { thread, exchange } = held;
    const again = waiting(exchange.id, exchange.comment);
    thread.exchanges[thread.exchanges.indexOf(exchange)] = again;
    this.#sentAgain.add(again.id);
    this.#tell("thread", thread);
    return { id: again.id, ...askedOf(thread, again) };
  }

  #exchange(id: string): { thread: Thread; exchange: Exchange } | undefined {
    for (const thread of this.#threads.values()) {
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

  /**
   * Ends the open card of the permission request `request` under the comment or reply `id`, with
   * `decision`, the page's, or with none where `decision` is undefined, as the request was settled
   * elsewhere, and gives true; gives false, changing nothing, where no such card is open, as once
   * it ended.
   */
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
   * Takes the comment or reply `id` back, as it never reached the session for `why`, and with it
   * the thread that it opened; one that the page sent again stays, failed for `why`, as its thread
   * held it before. Leaves the threads alone where none holds it.
   */
  withdraw(id: string, why: string): void {
    if (this.#sentAgain.has(id)) {
      this.end(id, { failed: why });
      return;
    }
    const thread = this.#exchange(id)?.thread;
    if (thread === undefined) return;
    if (thread.id === id) {
      this.resolve(id);
      return;
    }
    thread.exchanges = thread.exchanges.filter((exchange) => exchange.id !== id);
    this.#tell("thread", thread);
  }

  working(id: string): string[] | undefined {
    return this.#threads
      .get(id)
      ?.exchanges.filter(isWorking)
      .map((exchange) => exchange.id);
  }

  /**
   * Gives each open card of a permission request in the thread `id`, by its comment's or reply's id
   * and its request's, in the order made, or [] where none is open or no thread has that id.
   */
  openPermissions(id: string): Array<{ id: string; request: string }> {
    return (this.#threads.get(id)?.exchanges ?? []).flatMap((exchange) =>
      (exchange.permissions ?? [])
        .filter((permission) => permission.ended !== true)
        .map(({ request }) => ({ id: exchange.id, request })),
    );
  }

  /** Takes the thread `id` off the page. Gives false where no thread has that id. */
  resolve(id: string): boolean {
    if (!this.#threads.delete(id)) return false;
    this.#tell("resolved", { id });
    return true;
  }
}
