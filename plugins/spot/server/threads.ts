// Which threads of feedback the page shows: each opened by a comment on a file's lines or on the
// file as a whole, the comments and replies in it each with where it stands until Claude Code's
// answer comes, then with the answer, with another AI's quick answer where one came while it
// waited, and with what Claude Code said as it handed it to a subagent where it did, until the user
// resolves the thread.
import { WrongMessage } from "./message";
import type { Ending } from "./relay";
import {
  isCell,
  isLine,
  PROGRESS,
  type Exchange,
  type Lines,
  type Progress,
  type Thread,
} from "./thread";

/** A command of the page, without the id that the relay gives it. */
type Asked = { command: string; params: Record<string, unknown> };

function commentOf(params: Record<string, unknown>): string {
  const { comment } = params;
  if (typeof comment !== "string" || comment.trim() === "") {
    throw new WrongMessage('a comment\'s "comment" must be the text that the user wrote');
  }
  return comment.trim();
}

function linesOf(params: Record<string, unknown>): Lines | undefined {
  const { start, end, cell } = params;
  if (start === undefined && end === undefined && cell === undefined) return undefined;
  if (!isLine(start) || !isLine(end)) {
    throw new WrongMessage(
      'a comment\'s "start" and "end" must be line numbers, counted from 1, or both left out for the whole file',
    );
  }
  if (end < start) throw new WrongMessage('a comment\'s "end" must be no line before its "start"');
  if (cell === undefined) return { start, end };
  if (!isCell(cell) || end !== start) {
    throw new WrongMessage(
      'a comment\'s "cell" must be { "column": <column, counted from 1>, "header": <text>, "text": <text> } on one line, "start" and "end" the same, or left out',
    );
  }
  return { start, end, cell: { column: cell.column, header: cell.header, text: cell.text } };
}

// The parameters that the mod's hooks/commands.ts names the place by.
function placeOf(thread: Thread): Record<string, unknown> {
  return { path: thread.path, ...thread.lines };
}

/** The threads that the page shows, each told to the pages as it changes. */
export class Threads {
  #threads = new Map<string, Thread>();
  #tell: (event: string, data: unknown) => void;

  /**
   * Starts with `kept`, the threads that the server's last run left, in the order they were
   * opened, each comment or reply that still stood where it was without an answer, as the end of
   * its turn never reaches this run. Tells `tell` each change: the event `thread` with a thread
   * opened or changed, and `resolved` with `{ id }` of a thread that left the page.
   */
  constructor(kept: Thread[], tell: (event: string, data: unknown) => void) {
    for (const thread of kept) {
      for (const exchange of thread.exchanges) delete exchange.progress;
      this.#threads.set(thread.id, thread);
    }
    this.#tell = tell;
  }

  /** Gives each thread, in the order they were opened. */
  all(): Thread[] {
    return [...this.#threads.values()];
  }

  /**
   * Takes the page's command `id` before the mod does, and gives what the mod is to take. A
   * `comment`, `{ path, start?, end?, cell?, comment }`, opens a thread under `id`; a `reply`,
   * `{ thread, comment }`, adds to the thread of that id, and the mod takes it as `{ path, start?,
   * end?, cell?, comment }` of that thread. Any other command passes as it came. Throws WrongMessage, naming
   * what it accepts, for parameters of neither shape and for a reply to no thread on the page.
   */
  take(id: string, asked: Asked): Asked {
    if (asked.command === "comment") return this.#open(id, asked.params);
    if (asked.command === "reply") return this.#reply(id, asked.params);
    return asked;
  }

  #open(id: string, params: Record<string, unknown>): Asked {
    const { path } = params;
    if (typeof path !== "string" || path === "") {
      throw new WrongMessage(
        "a comment's \"path\" must be the path of a file from the repository's top",
      );
    }
    const lines = linesOf(params);
    const comment = commentOf(params);
    const thread: Thread = {
      id,
      path,
      ...(lines && { lines }),
      exchanges: [{ id, comment, progress: "taken" }],
    };
    this.#threads.set(id, thread);
    this.#tell("thread", thread);
    return { command: "comment", params: { ...placeOf(thread), comment } };
  }

  #reply(id: string, params: Record<string, unknown>): Asked {
    const thread = this.#threads.get(String(params.thread));
    if (thread === undefined) {
      throw new WrongMessage('a reply\'s "thread" must be the id of a thread on the page');
    }
    const comment = commentOf(params);
    thread.exchanges.push({ id, comment, progress: "taken" });
    this.#tell("thread", thread);
    return { command: "reply", params: { ...placeOf(thread), comment } };
  }

  // The comment or reply `id`, with the thread that holds it, where a thread on the page does.
  #exchange(id: string): { thread: Thread; exchange: Exchange } | undefined {
    for (const thread of this.#threads.values()) {
      const exchange = thread.exchanges.find((each) => each.id === id);
      if (exchange !== undefined) return { thread, exchange };
    }
    return undefined;
  }

  // Changes the comment or reply `id` by `change`, where a thread on the page holds it, and tells
  // the pages of its thread where `change` gives true, as it changed it.
  #change(id: string, change: (exchange: Exchange) => boolean): void {
    const held = this.#exchange(id);
    if (held !== undefined && change(held.exchange)) this.#tell("thread", held.thread);
  }

  /**
   * Moves the comment or reply `id` on to `progress`. Leaves the threads alone where none holds it,
   * as once its thread was resolved, where its turn has ended, and where it already stands at
   * `progress` or later, as the mod's word of a later step may come first.
   */
  advance(id: string, progress: Progress): void {
    this.#change(id, (exchange) => {
      if (exchange.progress === undefined) return false;
      if (PROGRESS.indexOf(progress) <= PROGRESS.indexOf(exchange.progress)) return false;
      exchange.progress = progress;
      return true;
    });
  }

  /**
   * Puts `interim`, another AI's quick answer of what Claude Code is busy with, with the comment or
   * reply `id`. Leaves the threads alone where none holds it, as once its thread was resolved, and
   * where it no longer waits for Claude Code, as once its turn runs or has ended, since the quick
   * answer then no longer holds.
   */
  putInterim(id: string, interim: string): void {
    this.#change(id, (exchange) => {
      if (exchange.progress !== "taken" && exchange.progress !== "waiting") return false;
      exchange.interim = interim;
      return true;
    });
  }

  /**
   * Puts `handoff`, the sentence that Claude Code ended its turn with as it handed the comment or
   * reply `id` to a subagent, with it, leaving where it stands as it is, as the subagent's report is
   * its answer to come. Leaves the threads alone where none holds it, as once its thread was
   * resolved.
   */
  putHandoff(id: string, handoff: string): void {
    this.#change(id, (exchange) => {
      exchange.handoff = handoff;
      return true;
    });
  }

  /**
   * Puts how the turn of the comment or reply `id` ended with it, in place of where it stood:
   * Claude Code's answer, or that the user interrupted the turn. Leaves the threads alone where
   * none holds it, as once its thread was resolved.
   */
  end(id: string, ending: Ending): void {
    this.#change(id, (exchange) => {
      delete exchange.progress;
      Object.assign(exchange, ending);
      return true;
    });
  }

  /**
   * Takes the comment or reply `id` back, as it never reached the session, and with it the thread
   * that it opened. Leaves the threads alone where none holds it.
   */
  withdraw(id: string): void {
    const thread = this.#exchange(id)?.thread;
    if (thread === undefined) return;
    if (thread.id === id) {
      this.resolve(id);
      return;
    }
    thread.exchanges = thread.exchanges.filter((exchange) => exchange.id !== id);
    this.#tell("thread", thread);
  }

  /** Takes the thread `id` off the page. Gives false where no thread has that id. */
  resolve(id: string): boolean {
    if (!this.#threads.delete(id)) return false;
    this.#tell("resolved", { id });
    return true;
  }
}
