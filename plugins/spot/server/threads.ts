// Which threads of feedback the page shows, and where each comment and reply in them and its cards
// of questions and of permission requests stand, until the user resolves the thread.
import type { Answers, Choice, Question } from "./choice";
import { WrongMessage } from "./message";
import type { Decision, PermissionRequest } from "./permission";
import type { Command } from "./relay";
import {
  isUnfinished,
  isWorking,
  linesIn,
  onDiffIn,
  PROGRESS,
  type Ending,
  type Exchange,
  type Place,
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

// The parameters that the mod's hooks/commands.ts names the place by, none for a thread on no file.
function placeOf(thread: Thread): Record<string, unknown> {
  return {
    ...(thread.path !== undefined && { path: thread.path }),
    ...(thread.diff !== undefined && { diff: thread.diff }),
    ...thread.lines,
  };
}

// The mod gives a reply the thread before it in this form.
function earlierOf(exchanges: Exchange[]): Array<{ comment: string; answer?: string }> {
  return exchanges.map((exchange) => ({
    comment: exchange.comment,
    ...(exchange.answer !== undefined && { answer: exchange.answer }),
  }));
}

// Where a message of `exchange` that comes now shows: with the comment or reply itself where no
// message of its thread came after it yet, else below the newest comment or reply, after each
// message put below one before. Where the newest message shows below a comment or reply that the
// thread no longer holds, which the page shows last, it shows below that message.
function placeNow(thread: Thread, exchange: Exchange): Place | undefined {
  const places = thread.exchanges.flatMap((each) =>
    [...(each.said ?? []).map((said) => said.at), each.handoffAt, each.endingAt].filter(
      (place) => place !== undefined,
    ),
  );
  const ids = new Set(thread.exchanges.map((each) => each.id));
  const newest = places.toSorted((one, other) => one.nth - other.nth).at(-1);
  const apart = newest !== undefined && !ids.has(newest.after) ? newest.after : undefined;
  const later = thread.exchanges.slice(thread.exchanges.indexOf(exchange) + 1);
  if (
    apart === undefined &&
    later.length === 0 &&
    !places.some((place) => place.after === exchange.id)
  ) {
    return undefined;
  }
  return { after: apart ?? later.at(-1)?.id ?? exchange.id, nth: (newest?.nth ?? 0) + 1 };
}

function putAt(exchange: Exchange, key: "handoffAt" | "endingAt", place: Place | undefined): void {
  if (place === undefined) delete exchange[key];
  else exchange[key] = place;
}

function keep(exchange: Exchange, text: string | undefined, at: Place | undefined): void {
  if (text === undefined) return;
  exchange.said = [...(exchange.said ?? []), { text, ...(at && { at }) }];
}

// The handoff of `exchange` stays in `said`, where it showed, as a new one takes its place.
function keepHandoff(exchange: Exchange): void {
  keep(exchange, exchange.handoff, exchange.handoffAt);
}

// The handoff and the answer of `exchange` stay in `said`, in the order they came, each where it
// showed, as a new text comes after the answer.
function keepAnswer(exchange: Exchange): void {
  keepHandoff(exchange);
  keep(exchange, exchange.answer, exchange.endingAt);
  delete exchange.handoff;
  delete exchange.handoffAt;
  delete exchange.answer;
  delete exchange.endingAt;
}

// The answer of `exchange` stands as its handoff, where the answer showed, as it only said that
// the work goes on, and the handoff before it stays, where it showed.
function answerAsHandoff(exchange: Exchange, answer: string): void {
  keepHandoff(exchange);
  delete exchange.answer;
  exchange.handoff = answer;
  putAt(exchange, "handoffAt", exchange.endingAt);
  delete exchange.endingAt;
}

function openChoiceOf(exchange: Exchange): Choice | undefined {
  const last = exchange.choices?.at(-1);
  return last?.ended === true ? undefined : last;
}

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
  #chosen = new Set<string>();
  #sentAgain = new Set<string>();
  #tell: (event: string, data: unknown) => void;

  /**
   * Starts with `kept`, the threads that the server's last run left, in the order they were
   * opened, each comment or reply that still stood where it was without an answer, each card still
   * open ended with no answers, and each permission request still open ended with no decision, as
   * the end of neither its work nor its card reaches this run.
   * Tells `tell` each change: the event `thread` with a thread opened or changed, and `resolved`
   * with `{ id }` of a thread that left the page.
   */
  constructor(kept: Thread[], tell: (event: string, data: unknown) => void) {
    for (const thread of kept) {
      for (const exchange of thread.exchanges) {
        delete exchange.progress;
        const open = openChoiceOf(exchange);
        if (open !== undefined) open.ended = true;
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

  /**
   * Takes the page's command `id` before the mod does, and gives what the mod is to take. A
   * `comment`, `{ path?, diff?, start?, end?, side?, cell?, comment }`, opens a thread under `id`,
   * on the pull request's diff where `diff` is true, on no file where `path` and the lines are left
   * out; a `reply`, `{ thread, comment }`, adds to the thread of that id, and the mod takes it as
   * `{ path?, diff?, start?, end?, side?, cell?, earlier, comment }` of that thread, `earlier`
   * being each comment and reply in it before this one, oldest first, as `{ comment, answer? }`,
   * with Claude Code's answer where it came. Any other command passes as it came. Throws
   * WrongMessage, naming what it accepts, for parameters of neither shape, for `diff` and a side of
   * the lines that don't go together, and for a reply to no thread on the page.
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
    const diff = onDiffIn(params, lines);
    if (path === undefined && diff) {
      throw new WrongMessage(
        'a comment on the pull request\'s diff must name its file by its "path"',
      );
    }
    const comment = commentOf(params);
    const thread: Thread = {
      id,
      ...(path !== undefined && { path }),
      ...(diff && { diff }),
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
    const earlier = earlierOf(thread.exchanges);
    thread.exchanges.push({ id, comment, progress: "taken" });
    this.#tell("thread", thread);
    return { command: "reply", params: { ...placeOf(thread), earlier, comment } };
  }

  /**
   * Takes the page's command to send again, `{ exchange: <id> }`, the comment or reply of that id
   * whose work was interrupted or failed, and gives what the mod is to take: under that id, the
   * comment or reply as take gives the mod a new one, a reply with only what comes before it in its
   * thread. The comment or reply stands at `taken` again, with none of what its last work said, and
   * its thread is told. Throws WrongMessage, naming what it accepts, where no comment or reply of
   * that id on the page was interrupted or failed.
   */
  sendAgain(params: Record<string, unknown>): Command {
    const id = params.exchange;
    const held = typeof id === "string" ? this.#exchange(id) : undefined;
    if (held === undefined || !isUnfinished(held.exchange)) {
      throw new WrongMessage(
        'a command to send again must name by its "exchange" the id of a comment or reply on the page whose work was interrupted or failed',
      );
    }
    const { thread, exchange } = held;
    const at = thread.exchanges.indexOf(exchange);
    const { comment } = exchange;
    thread.exchanges[at] = { id: exchange.id, comment, progress: "taken" };
    this.#sentAgain.add(exchange.id);
    this.#tell("thread", thread);
    const place = placeOf(thread);
    if (at === 0) return { id: exchange.id, command: "comment", params: { ...place, comment } };
    const earlier = earlierOf(thread.exchanges.slice(0, at));
    return { id: exchange.id, command: "reply", params: { ...place, earlier, comment } };
  }

  #exchange(id: string): { thread: Thread; exchange: Exchange } | undefined {
    for (const thread of this.#threads.values()) {
      const exchange = thread.exchanges.find((each) => each.id === id);
      if (exchange !== undefined) return { thread, exchange };
    }
    return undefined;
  }

  #change(id: string, change: (exchange: Exchange, thread: Thread) => boolean): void {
    const held = this.#exchange(id);
    if (held !== undefined && change(held.exchange, held.thread)) this.#tell("thread", held.thread);
  }

  /**
   * Moves the comment or reply `id` on to `progress`. Leaves the threads alone where none holds it,
   * as once its thread was resolved, where its work has ended, and where it already stands at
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
   * Puts `handoff`, the sentence that Claude Code ended its turn with as it handed the comment or
   * reply `id` to a subagent, with it, leaving where it stands as it is, as the answer that the
   * session writes from the subagent's report is to come, below each message of its thread before
   * it, any handoff before, and then any answer it holds, kept in `said`, as a report's turn may
   * hand it on again. Leaves the threads alone where none holds it, as once its thread was resolved.
   */
  putHandoff(id: string, handoff: string): void {
    this.#change(id, (exchange, thread) => {
      const place = placeNow(thread, exchange);
      keepAnswer(exchange);
      putAt(exchange, "handoffAt", place);
      exchange.handoff = handoff;
      return true;
    });
  }

  /**
   * Holds the comment or reply `id` `deferred`, waiting its turn, as Claude Code put its work after
   * other work: an answer that it holds stands as its `handoff`, where the answer showed, as that
   * answer only said so, any handoff before kept in `said`, and the answer that the session writes
   * once its work has run is to come. Leaves the threads alone where none holds it, as once its
   * thread was resolved.
   */
  defer(id: string): void {
    this.#change(id, (exchange) => {
      const { answer } = exchange;
      if (answer !== undefined) answerAsHandoff(exchange, answer);
      exchange.progress = "deferred";
      return true;
    });
  }

  /**
   * Takes up again the work on the comment or reply `id` that waits its turn, or whose turn ended
   * with an answer, as a subagent that a later turn started works on it: it stands `running` again,
   * an answer that it held stands as its `handoff`, where the answer showed, any handoff before
   * kept in `said`, and the answer that the session writes from the subagent's report is to come.
   * Leaves the threads alone where none holds it, as once its thread was resolved, and where it
   * neither waits its turn nor holds an answer, as while its work still runs.
   */
  resume(id: string): void {
    this.#change(id, (exchange) => {
      if (exchange.progress === "deferred") {
        exchange.progress = "running";
        return true;
      }
      const { answer } = exchange;
      if (answer === undefined) return false;
      answerAsHandoff(exchange, answer);
      exchange.progress = "running";
      return true;
    });
  }

  /**
   * Ends the work on the comment or reply `id` that a later reply of its thread took on, as the
   * subagent that worked on it now works on the later reply: its `handoff` stands as its answer,
   * where the handoff showed, and
   * the answer that the session writes from the subagent's report goes to the later reply. Leaves
   * the threads alone where none holds it, as once its thread was resolved, and where it doesn't run
   * with a handoff, as once its work ended.
   */
  passOn(id: string): void {
    this.#change(id, (exchange) => {
      const { handoff } = exchange;
      if (exchange.progress !== "running" || handoff === undefined) return false;
      delete exchange.progress;
      delete exchange.handoff;
      exchange.answer = handoff;
      putAt(exchange, "endingAt", exchange.handoffAt);
      delete exchange.handoffAt;
      return true;
    });
  }

  /**
   * Puts how the work on the comment or reply `id` ended with it, in place of where it stood and of
   * how it ended before: Claude Code's answer, that the user interrupted it, or why it failed,
   * below each message of its thread before it. Where it holds an answer, as each report on its
   * work ends a turn, its handoff and that answer stay in `said`, in the order they came. Leaves the
   * threads alone where none holds it, as once its thread was resolved.
   */
  end(id: string, ending: Ending): void {
    this.#sentAgain.delete(id);
    this.#change(id, (exchange, thread) => {
      delete exchange.progress;
      if (exchange.answer !== undefined) keepAnswer(exchange);
      delete exchange.interrupted;
      delete exchange.failed;
      putAt(exchange, "endingAt", placeNow(thread, exchange));
      Object.assign(exchange, ending);
      return true;
    });
  }

  /**
   * Opens a card of `questions` under the comment or reply `id`, as a turn that works on it asks
   * them, after each card it holds. Leaves the threads alone where none holds it, as once its thread
   * was resolved.
   */
  ask(id: string, questions: Question[]): void {
    this.#change(id, (exchange) => {
      exchange.choices = [...(exchange.choices ?? []), { questions }];
      return true;
    });
  }

  /**
   * Takes the page's `answers` for the open card of the comment or reply `id`, for the mod, and
   * gives true; gives false, taking none, where no open card under `id` waits for an answer, as once
   * it ended or took one already. Throws WrongMessage, naming the card's questions, where `answers`
   * don't answer each of them, and no other, with text.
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
   * Opens a card of the permission request `asked` under the comment or reply `id`, as a turn or a
   * subagent that works on it makes the request, after each card it holds, and gives true; gives
   * false, opening none, where no thread holds it, as once its thread was resolved.
   */
  requestPermission(id: string, asked: PermissionRequest): boolean {
    const held = this.#exchange(id);
    if (held === undefined) return false;
    const { exchange, thread } = held;
    exchange.permissions = [...(exchange.permissions ?? []), { ...asked }];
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

  /**
   * Gives the id of each comment and reply of the thread `id` whose work runs, as isWorking of
   * thread.ts takes it, oldest first, [] where none does, or undefined where no thread has that id.
   */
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
