import {
  AGAIN_REFUSED,
  type Command,
  REPLY_REFUSED,
  type ThreadCommand,
} from "../../contract/commands";
import type { ServerEvents } from "../../contract/events";
import { WrongMessage } from "../../contract/message";
import {
  type Decision,
  type Ending,
  type Exchange,
  isUnfinished,
  isWorking,
  type PermissionRequest,
  placeIn,
  placeParamsOf,
  type Said,
  STATES,
  type State,
  type Thread,
} from "../../contract/thread";
import type { View } from "../../contract/view";
import type { KeptWork } from "../infra/storage";
import { keeping, Refusal } from "./refusal";

export type Tell = <E extends "thread" | "resolved">(event: E, data: ServerEvents[E]) => void;

const LEFT_BY_LAST_RUN = "spot's server stopped before the work ended.";

type Held = { thread: Thread; exchange: Exchange };

function onPage(threads: Map<string, Thread>, id: string): Thread | undefined {
  const thread = threads.get(id);
  return thread?.resolved === true ? undefined : thread;
}

function exchangeIn(threads: Map<string, Thread>, id: string): Held | undefined {
  for (const thread of threads.values()) {
    if (thread.resolved === true) continue;
    const exchange = thread.exchanges.find((each) => each.id === id);
    if (exchange !== undefined) return { thread, exchange };
  }
  return undefined;
}

function commandFor(thread: Thread, { id, comment }: Exchange): Command {
  const place = placeParamsOf(thread);
  if (id === thread.exchanges[0]?.id) {
    return { id, command: "comment", params: { ...place, comment } };
  }
  return { id, command: "reply", params: { ...place, thread: thread.id, comment } };
}

function openCards(exchange: Exchange) {
  return (exchange.permissions ?? []).filter((permission) => permission.ended !== true);
}

function leftByLastRun(thread: Thread, working: readonly string[]): Thread {
  const left = structuredClone(thread);
  for (const exchange of left.exchanges) {
    if (isWorking(exchange) && !working.includes(exchange.id)) {
      Object.assign(exchange, { state: "done", failed: LEFT_BY_LAST_RUN });
    }
    for (const permission of exchange.permissions ?? []) permission.ended = true;
  }
  return left;
}

export class Threads {
  #threads: Map<string, Thread>;
  #view: View;
  #sentAgain = new Set<string>();
  #keep: (work: KeptWork) => void;
  #tell: Tell;

  constructor(from: {
    work: KeptWork;
    working: readonly string[];
    keep: (work: KeptWork) => void;
    tell: Tell;
  }) {
    this.#threads = new Map(
      from.work.threads.map((thread) => [thread.id, leftByLastRun(thread, from.working)]),
    );
    this.#view = from.work.view;
    this.#keep = from.keep;
    this.#tell = from.tell;
  }

  shown(): Thread[] {
    return this.review().filter((thread) => thread.resolved !== true);
  }

  review(): Thread[] {
    return [...this.#threads.values()];
  }

  view(): View {
    return this.#view;
  }

  keepView(view: View): void {
    keeping(() => this.#keep({ threads: this.review(), view }));
    this.#view = view;
  }

  #copy(): Map<string, Thread> {
    return new Map(this.review().map((thread) => [thread.id, structuredClone(thread)]));
  }

  #commit(next: Map<string, Thread>): void {
    keeping(() => this.#keep({ threads: [...next.values()], view: this.#view }));
    this.#threads = next;
  }

  #change(id: string, change: (exchange: Exchange) => boolean): boolean {
    const next = this.#copy();
    const held = exchangeIn(next, id);
    if (held === undefined || !change(held.exchange)) return false;
    this.#commit(next);
    this.#tell("thread", held.thread);
    return true;
  }

  take(command: ThreadCommand): Command {
    if (command.command === "again") return this.#sendAgain(command.params.exchange);
    const { id, params } = command;
    const exchange: Exchange = { id, comment: params.comment, state: "waiting" };
    const next = this.#copy();
    let thread: Thread;
    if (command.command === "comment") {
      thread = { id, ...placeIn(command.params), exchanges: [exchange] };
      next.set(id, thread);
    } else {
      const named = onPage(next, command.params.thread);
      if (named === undefined) throw new WrongMessage(REPLY_REFUSED);
      named.exchanges.push(exchange);
      thread = named;
    }
    this.#commit(next);
    this.#tell("thread", thread);
    return commandFor(thread, exchange);
  }

  #sendAgain(id: string): Command {
    const next = this.#copy();
    const held = exchangeIn(next, id);
    if (held === undefined || !isUnfinished(held.exchange)) throw new WrongMessage(AGAIN_REFUSED);
    const { thread, exchange } = held;
    const again: Exchange = { id, comment: exchange.comment, state: "waiting" };
    thread.exchanges[thread.exchanges.indexOf(exchange)] = again;
    this.#commit(next);
    this.#sentAgain.add(id);
    this.#tell("thread", thread);
    return commandFor(thread, again);
  }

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
    this.#change(id, (exchange) => {
      Object.assign(exchange, { state: "done" }, ending);
      return true;
    });
    this.#sentAgain.delete(id);
  }

  withdraw(id: string, why: string): void {
    if (this.#sentAgain.has(id)) {
      this.end(id, { failed: why });
      return;
    }
    const next = this.#copy();
    const thread = exchangeIn(next, id)?.thread;
    if (thread === undefined) return;
    if (thread.id === id) next.delete(id);
    else thread.exchanges = thread.exchanges.filter((exchange) => exchange.id !== id);
    this.#commit(next);
    if (thread.id === id) this.#tell("resolved", { id });
    else this.#tell("thread", thread);
  }

  requestPermission(id: string, asked: PermissionRequest): boolean {
    return this.#change(id, (exchange) => {
      const after = exchange.messages?.length ?? 0;
      exchange.permissions = [...(exchange.permissions ?? []), { ...asked, after }];
      return true;
    });
  }

  endPermission(id: string, request: string, decision?: Decision): void {
    const isEnded = this.#change(id, (exchange) => {
      const open = openCards(exchange).find((each) => each.request === request);
      if (open === undefined) return false;
      open.ended = true;
      if (decision !== undefined) open.decision = decision;
      return true;
    });
    if (!isEnded && decision !== undefined) {
      throw new Refusal("ended", "the permission request has ended");
    }
  }

  #found(threads: Map<string, Thread>, id: string): Thread {
    const thread = onPage(threads, id);
    if (thread === undefined) throw new Refusal("missing", "no such thread on the page");
    return thread;
  }

  working(id: string): string[] {
    return this.#found(this.#threads, id)
      .exchanges.filter(isWorking)
      .map((exchange) => exchange.id);
  }

  resolve(id: string): { working: string[]; requests: string[] } {
    const working = this.working(id);
    const next = this.#copy();
    const thread = this.#found(next, id);
    const cards = thread.exchanges.flatMap(openCards);
    for (const card of cards) card.ended = true;
    thread.resolved = true;
    this.#commit(next);
    this.#tell("resolved", { id });
    return { working, requests: cards.map((card) => card.request) };
  }
}
