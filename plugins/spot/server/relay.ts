// What passes between the page and the mod: each command that the page sends, held until the mod
// takes it, each answer to a card that the page gives, held for the mod the same way, and each
// event that the page is sent on its stream.
import { isAnswers, questionsIn, type Answers, type Question } from "./choice";
import { isObject, WrongMessage } from "./message";
import type { Progress } from "./thread";

/** A command of the page, as the mod takes it. Also in the mod, as hooks/register.ts's Command. */
export type Command = { id: string; command: string; params: Record<string, unknown> };

/** How the turn that a comment or reply started ended: with Claude Code's answer, or interrupted. */
export type Ending = { answer: string } | { interrupted: true };

const NAME = /^[a-z][a-z-]*$/;
// A stream with nothing to send is cut by proxies and browsers that wait too long, so a comment
// goes on it this often.
const KEEP_ALIVE_MS = 10_000;

// One server-sent event, as the page's api/server.ts reads it.
function eventText(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/**
 * Gives the JSON object of `text`. Throws WrongMessage, saying that `what` must be one, for any
 * other text.
 */
export function objectOf(text: string, what: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new WrongMessage(`${what} must be JSON`);
  }
  if (!isObject(value)) throw new WrongMessage(`${what} must be a JSON object`);
  return value;
}

// The id of a command that the mod's JSON names under "id". Throws WrongMessage, saying that the
// "id" of `what` must be one, for any other value.
function idOf(id: unknown, what: string): string {
  if (typeof id !== "string") throw new WrongMessage(`${what}'s "id" must be a command's id`);
  return id;
}

// The text of a note that the mod's JSON holds, its spaces at either end left off. Throws
// WrongMessage, with `refusal`, for any other value, and for text of spaces alone. Also in the mod,
// which posts no handoff of no text, in hooks/register.ts's postEnding.
function noteOf(note: unknown, refusal: string): string {
  if (typeof note !== "string" || note.trim() === "") throw new WrongMessage(refusal);
  return note.trim();
}

/**
 * Gives the command and its parameters of a page's JSON, `{ "command": <name>, "params": {...} }`,
 * the name of lowercase letters and hyphens. Throws WrongMessage, naming what it accepts, for any
 * other text.
 */
export function commandOf(text: string): Omit<Command, "id"> {
  const { command, params } = objectOf(text, "a command");
  if (typeof command !== "string" || !NAME.test(command)) {
    throw new WrongMessage(
      'a command\'s "command" must be a name of lowercase letters and hyphens',
    );
  }
  if (!isObject(params)) throw new WrongMessage('a command\'s "params" must be a JSON object');
  return { command, params };
}

/**
 * Gives the id and the result of the mod's JSON, `{ "id": <a command's id>, "result": <any> }`.
 * Throws WrongMessage, naming what it accepts, for any other text.
 */
export function resultOf(text: string): { id: string; result: unknown } {
  const { id, result } = objectOf(text, "a result");
  return { id: idOf(id, "a result"), result };
}

/**
 * Gives the id and how the turn ended of the mod's JSON, `{ "id": <a command's id>, "answer": <text>
 * }` with Claude Code's answer to the prompt of that command, or `{ "id": <a command's id>,
 * "interrupted": true }` where the user interrupted the turn. Throws WrongMessage, naming what it
 * accepts, for any other text.
 */
export function endingOf(text: string): { id: string; ending: Ending } {
  const message = objectOf(text, "an answer");
  const id = idOf(message.id, "an answer");
  const { answer, interrupted } = message;
  if (interrupted === true && answer === undefined) return { id, ending: { interrupted } };
  if (typeof answer !== "string" || interrupted !== undefined) {
    throw new WrongMessage(
      'an answer must hold either "answer", the text of Claude Code\'s answer, or "interrupted": true',
    );
  }
  return { id, ending: { answer } };
}

/**
 * Gives the id and where it stands of the mod's JSON, `{ "id": <a command's id>, "progress":
 * "waiting" }` while Claude Code is busy with another turn, or `{ "id": <a command's id>,
 * "progress": "running" }` once the turn that its prompt started runs. Throws WrongMessage, naming
 * what it accepts, for any other text.
 */
export function progressOf(text: string): { id: string; progress: Progress } {
  const message = objectOf(text, "a step");
  const id = idOf(message.id, "a step");
  const { progress } = message;
  if (progress !== "waiting" && progress !== "running") {
    throw new WrongMessage('a step\'s "progress" must be "waiting" or "running"');
  }
  return { id, progress };
}

/**
 * Gives the id and the quick word of the mod's JSON,
 * `{ "id": <a command's id>, "interim": <text> }`, with what Claude Code said at once in that
 * command's thread while it was busy, its spaces at either end left off. Throws WrongMessage,
 * naming what it accepts, for any other text, and for a quick word of no text.
 */
export function interimOf(text: string): { id: string; interim: string } {
  const message = objectOf(text, "a quick word");
  const id = idOf(message.id, "a quick word");
  const interim = noteOf(message.interim, 'a quick word\'s "interim" must be its text');
  return { id, interim };
}

/**
 * Gives the id and the note of the mod's JSON, `{ "id": <a command's id>, "handoff": <text> }`, with
 * the sentence that Claude Code ended its turn with as it handed that command's prompt to a
 * subagent, its spaces at either end left off. Throws WrongMessage, naming what it accepts, for any
 * other text, and for a note of no text.
 */
export function handoffOf(text: string): { id: string; handoff: string } {
  const message = objectOf(text, "a handoff");
  const id = idOf(message.id, "a handoff");
  const handoff = noteOf(
    message.handoff,
    'a handoff\'s "handoff" must be the text that Claude Code handed the question on with',
  );
  return { id, handoff };
}

/**
 * Gives the id and the questions of the mod's JSON, `{ "id": <a command's id>, "questions": [...] }`,
 * with AskUserQuestion's questions that the turn of that command's prompt asks, as questionsIn of
 * choice.ts reads them. Throws WrongMessage, naming what it accepts, for any other text.
 */
export function askedOf(text: string): { id: string; questions: Question[] } {
  const message = objectOf(text, "a question");
  return { id: idOf(message.id, "a question"), questions: questionsIn(message.questions) };
}

// The answers of `what`'s JSON, as choice.ts's isAnswers takes them. Throws WrongMessage, saying
// that the "answers" of `what` must be such, for any other value.
function answersOf(answers: unknown, what: string): Answers {
  if (!isAnswers(answers)) {
    throw new WrongMessage(
      `${what}'s "answers" must be an object that maps each question's text to its answer's text`,
    );
  }
  return answers;
}

/**
 * Gives the id and the answers of the mod's JSON, `{ "id": <a command's id>, "answers": {...} }`,
 * with the answers that reached Claude Code for the open card of that command's comment or reply,
 * or `{ "id": <a command's id> }` where its question closed with no answer. Throws WrongMessage,
 * naming what it accepts, for any other text.
 */
export function choiceEndOf(text: string): { id: string; answers?: Answers } {
  const message = objectOf(text, "an ended card");
  const id = idOf(message.id, "an ended card");
  if (message.answers === undefined) return { id };
  return { id, answers: answersOf(message.answers, "an ended card") };
}

/**
 * Gives the id and the answers of the page's JSON, `{ "id": <a command's id>, "answers": {...} }`,
 * with what the user answered on the open card of that command's comment or reply. Throws
 * WrongMessage, naming what it accepts, for any other text.
 */
export function chosenOf(text: string): { id: string; answers: Answers } {
  const message = objectOf(text, "a choice");
  return {
    id: idOf(message.id, "a choice"),
    answers: answersOf(message.answers, "a choice"),
  };
}

/** Gives whether a command's result is a refusal, `{ "error": <why> }`, as the mod writes one. */
export function isRefusal(result: unknown): boolean {
  return isObject(result) && typeof result.error === "string";
}

/** The commands held for the mod and the pages that follow the stream of events. */
export class Relay {
  #held: Command[] = [];
  #pages = new Set<ReadableStreamDefaultController<string>>();

  /** Holds the command for the mod, its result coming back under its id. */
  hold(command: Command): void {
    this.#held.push(command);
  }

  /** Gives each command held, in the order the page sent them, and holds none after. */
  take(): Command[] {
    return this.#held.splice(0);
  }

  /** Sends the event, its data as JSON, to each page that follows the stream. */
  tell(event: string, data: unknown): void {
    const message = eventText(event, data);
    for (const page of this.#pages) page.enqueue(message);
  }

  /**
   * Gives a page's stream of server-sent events, which starts with the event `ready`, its data
   * `ready`, and ends when `signal` aborts.
   */
  stream(signal: AbortSignal, ready: unknown): ReadableStream<string> {
    const pages = this.#pages;
    let beat: ReturnType<typeof setInterval>;
    return new ReadableStream<string>({
      start(page) {
        pages.add(page);
        page.enqueue(eventText("ready", ready));
        beat = setInterval(() => page.enqueue(": keep-alive\n\n"), KEEP_ALIVE_MS);
        signal.addEventListener("abort", () => {
          clearInterval(beat);
          pages.delete(page);
          page.close();
        });
      },
    });
  }
}
