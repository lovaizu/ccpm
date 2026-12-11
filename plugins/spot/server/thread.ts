// The form of a thread of feedback, and its check. The server, which keeps it, and the page, which
// reads it, import it, so it uses only what JavaScript itself has.
import { isChoice, type Choice } from "./choice";
import { isObject, isText, WrongMessage } from "./message";
import { isPermission, type Permission } from "./permission";

/**
 * Where a comment or reply stands before the work on it ends, in the order it goes on: `taken`,
 * held by the server; `waiting`, with the mod while Claude Code is busy with another turn;
 * `running`, from the start of the first turn that works on it; `deferred`, waiting its turn, as
 * Claude Code put its work after other work, until a subagent takes it up and it runs again.
 */
export const PROGRESS = ["taken", "waiting", "running", "deferred"] as const;
export type Progress = (typeof PROGRESS)[number];

/**
 * How the work on a comment or reply ended: with Claude Code's answer, interrupted, or failed, with
 * why.
 */
export type Ending = { answer: string } | { interrupted: true } | { failed: string };

/**
 * A cell of a table in a rendered Markdown file: its column, counted from 1, the text of that
 * column's header, and its own text, each as the page shows it, either text maybe empty.
 */
export type Cell = { column: number; header: string; text: string };

/**
 * The side of the pull request's diff that lines are on: `old`, the file where the branch left the
 * pull request's base branch, which removed lines are counted on; `new`, the file in the working
 * tree, which every other line of the diff is counted on.
 */
const SIDES = ["old", "new"] as const;
export type Side = (typeof SIDES)[number];

/**
 * The lines a thread is on, from `start` to `end`, both counted from 1 and `start` no later; with
 * `side`, where they're lines of the pull request's diff, counted on that side; with `cell`, where
 * it's on one cell of the table's row that its one line holds.
 */
export type Lines = { start: number; end: number; side?: Side; cell?: Cell; text?: string };

/**
 * One comment or reply of a thread, under the id of the command that took it to the session: with
 * `progress`, where it stands, until the work on it ends; then with Claude Code's answer,
 * `interrupted` where the user interrupted the turn or the subagent that worked on it, or `failed`,
 * why that turn or subagent failed, as the mod says it; once interrupted or failed, the page may
 * send it again, which takes it back to `taken` with none of what its last work said.
 * `handoff` is the sentence that Claude Code ended its turn with, where it handed the comment or
 * reply to a subagent or put its work after other work, or where a subagent that a later turn
 * started took up its work after that sentence stood as its answer; the session then writes
 * `answer` from the subagent's report, and
 * `handoff` stays once the answer comes. `said` are the texts that stood as its `handoff` or its
 * `answer` before, oldest first, each kept as a later one took its place, as its work was taken up
 * again, a report's turn handed it on again, or another report's turn ended. Where a
 * later reply of its thread takes the subagent on, `handoff` stands as its answer instead. `choices` are the cards of questions that its turns
 * asked, in the order asked, each but the last ended, as Claude Code asks one at a time. `permissions` are the cards of the permission
 * requests that its turns and subagents made, in the order made, several open at once where calls
 * run side by side. `handoffAt` and `endingAt` are where `handoff` and how its work ended show,
 * where they came after a later message of the thread; without, each shows with the comment or
 * reply itself.
 */
export type Exchange = {
  id: string;
  comment: string;
  progress?: Progress;
  said?: Said[];
  handoff?: string;
  handoffAt?: Place;
  choices?: Choice[];
  permissions?: Permission[];
  answer?: string;
  interrupted?: true;
  failed?: string;
  endingAt?: Place;
};

/**
 * Where a message of a thread shows that came after a later message: below the comment or reply
 * `after`, the newest of its thread when the message came, and below each message put below it
 * with a lower `nth`, as `nth` counts up across its thread in the order such messages came.
 */
export type Place = { after: string; nth: number };

/**
 * A text that stood as a comment's or reply's handoff or answer, with `at` where `handoffAt` or
 * `endingAt` put it.
 */
export type Said = { text: string; at?: Place };

/** Gives whether the work on `exchange` runs, in a turn or in a subagent, so the page may stop it. */
export function isWorking(exchange: Exchange): boolean {
  return exchange.progress === "running";
}

/** Gives whether the work on `exchange` was interrupted or failed, so the page may send it again. */
export function isUnfinished(exchange: Exchange): boolean {
  return exchange.interrupted === true || exchange.failed !== undefined;
}

/**
 * A thread on the lines `lines` of the file at `path`, from the repository's top, or on the whole
 * file where `lines` is absent, or a question on no file where `path` is absent too. With `diff`,
 * it's on the pull request's diff of the file, its lines each on their side of the diff; without,
 * on the file as it stands, its lines on no side. Its id is the id of the command of the comment
 * that opened it.
 */
export type Thread = {
  id: string;
  path?: string;
  diff?: true;
  lines?: Lines;
  exchanges: Exchange[];
};

function isLine(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

function isCell(value: unknown): value is Cell {
  return (
    isObject(value) &&
    isLine(value.column) &&
    typeof value.header === "string" &&
    typeof value.text === "string"
  );
}

// A cell lies on one line, its row's.
function holdsCell(start: number, end: number): boolean {
  return start === end;
}

function isSideOrNone(value: unknown): value is Side | undefined {
  return value === undefined || SIDES.includes(value as never);
}

/** Gives whether `value` holds to Lines, with a cell on one line alone. */
export function isLines(value: unknown): value is Lines {
  return (
    isObject(value) &&
    isLine(value.start) &&
    isLine(value.end) &&
    value.end >= value.start &&
    isSideOrNone(value.side) &&
    (value.text === undefined || isText(value.text)) &&
    (value.cell === undefined || (isCell(value.cell) && holdsCell(value.start, value.end)))
  );
}

/**
 * Gives the lines that a comment's parameters `start`, `end`, `side`, `cell` and `text` name, as the
 * page sends them, in the form of Lines, or undefined where all five are left out, as for the whole
 * file. Throws WrongMessage, naming what it accepts, where they name no lines as isLines takes them.
 */
export function linesIn(params: Record<string, unknown>): Lines | undefined {
  const { start, end, side, cell, text } = params;
  if ([start, end, side, cell, text].every((param) => param === undefined)) return undefined;
  if (!isLine(start) || !isLine(end)) {
    throw new WrongMessage(
      'a comment\'s "start" and "end" must be line numbers, counted from 1, or both left out for the whole file',
    );
  }
  if (end < start) throw new WrongMessage('a comment\'s "end" must be no line before its "start"');
  if (!isSideOrNone(side)) {
    throw new WrongMessage(
      'a comment\'s "side" must be "old" for removed lines of the pull request\'s diff or "new" for its other lines, or left out for lines of a file',
    );
  }
  if (text !== undefined && !isText(text)) {
    throw new WrongMessage(
      'a comment\'s "text" must be the text that the user selected on its lines, not empty, or left out',
    );
  }
  const lines: Lines = {
    start,
    end,
    ...(side !== undefined && { side }),
    ...(text !== undefined && { text }),
  };
  if (cell === undefined) return lines;
  if (!isCell(cell) || !holdsCell(start, end)) {
    throw new WrongMessage(
      'a comment\'s "cell" must be { "column": <column, counted from 1>, "header": <text>, "text": <text> } on one line, "start" and "end" the same, or left out',
    );
  }
  return { ...lines, cell: { column: cell.column, header: cell.header, text: cell.text } };
}

/**
 * Gives whether the comment of the parameters `params`, on `lines` as linesIn gives them from the
 * same parameters, is on the pull request's diff: true where `diff` is true, false where it's left
 * out. Throws WrongMessage, naming what it accepts, where `diff` is neither, and where `lines` have a
 * side but `diff` is left out, or `diff` is true but `lines` have no side.
 */
export function onDiffIn(params: Record<string, unknown>, lines: Lines | undefined): boolean {
  const { diff } = params;
  if (diff !== undefined && diff !== true) {
    throw new WrongMessage(
      "a comment's \"diff\" must be true for a comment on the pull request's diff, or left out for one on a file as it stands",
    );
  }
  const onDiff = diff === true;
  if (lines !== undefined && (lines.side !== undefined) !== onDiff) {
    throw new WrongMessage(
      'a comment on lines of the pull request\'s diff must have "diff" true and the "side" of its lines, and a comment on lines of a file neither',
    );
  }
  return onDiff;
}

function holdsDiff(value: Record<string, unknown>): boolean {
  const lines = value.lines as Lines | undefined;
  if (value.diff === undefined) return lines?.side === undefined;
  return (
    value.diff === true &&
    value.path !== undefined &&
    (lines === undefined || lines.side !== undefined)
  );
}

function isPlace(value: unknown): value is Place {
  return isObject(value) && isText(value.after) && isLine(value.nth);
}

function isSaid(value: unknown): value is Said {
  return (
    isObject(value) &&
    typeof value.text === "string" &&
    (value.at === undefined || isPlace(value.at))
  );
}

function isExchange(value: unknown): value is Exchange {
  return (
    isObject(value) &&
    isText(value.id) &&
    typeof value.comment === "string" &&
    (value.progress === undefined || PROGRESS.includes(value.progress as never)) &&
    (value.said === undefined || (Array.isArray(value.said) && value.said.every(isSaid))) &&
    (value.handoff === undefined || typeof value.handoff === "string") &&
    (value.handoffAt === undefined || isPlace(value.handoffAt)) &&
    (value.choices === undefined ||
      (Array.isArray(value.choices) && value.choices.every(isChoice))) &&
    (value.permissions === undefined ||
      (Array.isArray(value.permissions) && value.permissions.every(isPermission))) &&
    (value.answer === undefined || typeof value.answer === "string") &&
    (value.interrupted === undefined || value.interrupted === true) &&
    (value.failed === undefined || typeof value.failed === "string") &&
    (value.endingAt === undefined || isPlace(value.endingAt))
  );
}

/**
 * Gives whether `value` holds to Thread, with lines only where it has a path, and with lines on a
 * side of the diff exactly where `diff` is true.
 */
export function isThread(value: unknown): value is Thread {
  return (
    isObject(value) &&
    isText(value.id) &&
    (value.path === undefined ? value.lines === undefined : isText(value.path)) &&
    (value.lines === undefined || isLines(value.lines)) &&
    holdsDiff(value) &&
    Array.isArray(value.exchanges) &&
    value.exchanges.every(isExchange)
  );
}
