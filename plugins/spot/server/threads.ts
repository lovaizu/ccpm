// Which threads of feedback the page shows: each opened by a comment on a file's lines, on the file
// as a whole, or on no file, as a question asked before any file, the comments and replies in it
// each with where it stands until Claude Code's answer comes, then with the answer, with Claude
// Code's quick word where one came while it waited, with what Claude Code said as it handed it to a
// subagent where it did, and with each card of questions to choose that its turn asked, which takes
// one answer of the page's while it's open, until the user resolves the thread.
import type { Answers, Choice, Question } from "./choice";
import { WrongMessage } from "./message";
import type { Ending } from "./relay";
import { linesIn, PROGRESS, type Exchange, type Progress, type Thread } from "./thread";

/** A command of the page, without the id that the relay gives it. */
type Asked = { command: string; params: Record<string, unknown> };

function commentOf(params: Record<string, unknown>): string {
  const { comment } = params;
  if (typeof comment !== "string" || comment.trim() === "") {
    throw new WrongMessage('a comment\'s "comment" must be the text that the user wrote');
  }
  return comment.trim();
}

// The parameters that the mod's hooks/commands.ts names the place by, none for a thread on no file.
function placeOf(thread: Thread): Record<string, unknown> {
  return { ...(thread.path !== undefined && { path: thread.path }), ...thread.lines };
}

// The open card of `exchange`, its last, where that one hasn't ended.
function openChoiceOf(exchange: Exchange): Choice | undefined {
  const last = exchange.choices?.at(-1);
  return last?.ended === true ? undefined : last;
}

// Throws WrongMessage, naming what it accepts, where `answers` don't give each question of `choice`
// an answer of text, and no other.
function checkAnswers(choice: Choice, answers: Answers): void {
  const asked = choice.questions.map(({ question }) => question);
  const given = Object.keys(answers);
  if (
    given.length !== asked.length ||
    !asked.every((question) => (answers[question] ?? "").trim() !== "")
  ) {
    throw new WrongMessage(
      `an answer to a card must answer each of its questions, and no other, with text: ${JSON.stringify(asked)}`,
    );
  }
}

/** The threads that the page shows, each told to the pages as it changes. */
export class Threads {
  #threads = new Map<string, Thread>();
  // The ids of the comments and replies whose open card took the page's answer.
  #chosen = new Set<string>();
  #tell: (event: string, data: unknown) => void;

  /**
   * Starts with `kept`, the threads that the server's last run left, in the order they were
   * opened, each comment or reply that still stood where it was without an answer, and each card
   * still open ended with no answers, as the end of its turn, and of the call that asked the card,
   * never reaches this run. Tells `tell` each change: the event `thread` with a thread
   * opened or changed, and `resolved` with `{ id }` of a thread that left the page.
   */
  constructor(kept: Thread[], tell: (event: string, data: unknown) => void) {
    for (const thread of kept) {
      for (const exchange of thread.exchanges) {
        delete exchange.progress;
        const open = openChoiceOf(exchange);
        if (open !== undefined) open.ended = true;
      }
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
   * `comment`, `{ path?, start?, end?, cell?, comment }`, opens a thread under `id`, on no file
   * where `path` and the lines are left out; a `reply`, `{ thread, comment }`, adds to the thread of
   * that id, and the mod takes it as `{ path?, start?, end?, cell?, earlier, comment }` of that
   * thread, `earlier` being each comment and reply in it before this one, oldest first, as
   * `{ comment, answer? }`, with Claude Code's answer where it came. Any other command passes as it
   * came. Throws WrongMessage, naming what it accepts, for parameters of neither shape and for a
   * reply to no thread on the page.
   */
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
    const comment = commentOf(params);
    const thread: Thread = {
      id,
      ...(path !== undefined && { path }),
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
    const earlier = thread.exchanges.map((exchange) => ({
      comment: exchange.comment,
      ...(exchange.answer !== undefined && { answer: exchange.answer }),
    }));
    thread.exchanges.push({ id, comment, progress: "taken" });
    this.#tell("thread", thread);
    return { command: "reply", params: { ...placeOf(thread), earlier, comment } };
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
   * Puts `interim`, Claude Code's quick word of what it's busy with, with the comment or reply
   * `id`. Leaves the threads alone where none holds it, as once its thread was resolved, and
   * where it no longer waits for Claude Code, as once its turn runs or has ended, since the quick
   * word then no longer holds.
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
   * Opens a card of `questions` under the comment or reply `id`, as its turn asks them, after each
   * card it holds. Leaves the threads alone where none holds it, as once its thread was resolved.
   */
  ask(id: string, questions: Question[]): void {
    this.#change(id, (exchange) => {
      exchange.choices = [...(exchange.choices ?? []), { questions }];
      return true;
    });
  }

  /**
   * Takes the page's `answers` for the open card of the comment or reply `id`, for the mod, and
   * gives true; gives false, taking none, where no thread holds an open card under `id`, as once
   * the card ended, and where the card took an answer already, as the mod decides which answer ends
   * it. Throws WrongMessage, naming the card's questions, where `answers` don't answer each of them,
   * and no other, with text.
   */
  choose(id: string, answers: Answers): boolean {
    const exchange = this.#exchange(id)?.exchange;
    const open = exchange === undefined ? undefined : openChoiceOf(exchange);
    if (open === undefined || this.#chosen.has(id)) return false;
    checkAnswers(open, answers);
    this.#chosen.add(id);
    return true;
  }

  /**
   * Ends the open card of the comment or reply `id` with `answers`, those that reached Claude Code,
   * or with none where `answers` is undefined, as its question closed with no answer. Leaves the
   * threads alone where none holds an open card under `id`.
   */
  endChoice(id: string, answers: Answers | undefined): void {
    this.#chosen.delete(id);
    this.#change(id, (exchange) => {
      const open = openChoiceOf(exchange);
      if (open === undefined) return false;
      open.ended = true;
      if (answers !== undefined) open.answers = answers;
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
