// The form of a thread of feedback, and its check. The server, which keeps it, and the page, which
// reads it, import it, so it uses only what JavaScript itself has.
import { isQuestions, type Question } from "./choice";
import { isObject, isText, WrongMessage } from "./message";
import { isPermission, type Permission } from "./permission";

// In the order that a comment or reply goes on, as it never goes back.
export const STATES = ["waiting", "doing", "done"] as const;
export type State = (typeof STATES)[number];

export function isState(value: unknown): value is State {
  return STATES.includes(value as never);
}

export type Ending = { failed: string } | { stopped: true };

export type Said = { text: string } | { questions: Question[] };

export type Message = { id: string } & Said;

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

// `after` keeps where the card came among its worker's messages, which a list of its own loses.
type PermissionCard = Permission & { after: number };

export type Exchange = {
  id: string;
  comment: string;
  state: State;
  messages?: Message[];
  permissions?: PermissionCard[];
  failed?: string;
  stopped?: true;
};

// The page may stop work that is still to come or under way.
export function isWorking(exchange: Exchange): boolean {
  return exchange.state !== "done";
}

// The page may send again a comment or reply whose work failed or was stopped.
export function isUnfinished(exchange: Exchange): boolean {
  return exchange.stopped === true || exchange.failed !== undefined;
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

function isMessage(value: unknown): value is Message {
  return (
    isObject(value) &&
    isText(value.id) &&
    (value.questions === undefined
      ? typeof value.text === "string"
      : value.text === undefined && isQuestions(value.questions))
  );
}

// The answer that spot 0.3.0 kept takes the exchange's id, so that the view's ids of what the user
// had seen still name it.
function takeFormOfSpot030(value: Record<string, unknown>): void {
  if (value.state !== undefined) return;
  const { progress, answer, interrupted } = value;
  for (const field of ["progress", "interim", "handoff", "choices", "answer", "interrupted"]) {
    delete value[field];
  }
  value.state = progress === undefined ? "done" : "doing";
  if (isText(answer)) value.messages = [{ id: value.id, text: answer }];
  if (interrupted === true) value.stopped = true;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isPermissionCard(value: unknown): value is PermissionCard {
  return isObject(value) && isCount(value.after) && isPermission(value);
}

function isExchange(value: unknown): value is Exchange {
  if (isObject(value)) takeFormOfSpot030(value);
  return (
    isObject(value) &&
    isText(value.id) &&
    typeof value.comment === "string" &&
    isState(value.state) &&
    (value.messages === undefined ||
      (Array.isArray(value.messages) && value.messages.every(isMessage))) &&
    (value.permissions === undefined ||
      (Array.isArray(value.permissions) && value.permissions.every(isPermissionCard))) &&
    (value.failed === undefined || typeof value.failed === "string") &&
    (value.stopped === undefined || value.stopped === true)
  );
}

/**
 * Gives whether `value` holds to Thread, with lines only where it has a path, and with lines on a
 * side of the diff exactly where `diff` is true. Rewrites in place what spot 0.3.0 kept to this form,
 * so that the threads it kept still read.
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
