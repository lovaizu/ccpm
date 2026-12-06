// The form of a thread of feedback, and its check: the file it's on, or none for a question asked
// before any file, whether it's on the pull request's diff of that file, the lines it's on, with the
// side of the diff where they're on it and the cell of a table where it's on one, and each comment
// and reply in it with where it stands,
// Claude Code's quick word, what Claude Code said as it handed it to a subagent, and how its turn
// ended. The server, which keeps it, and the page, which reads it, import it, so it uses only what
// JavaScript itself has.
import { isObject, isText, WrongMessage } from "./message";

/**
 * Where a comment or reply stands before the turn that it started ends, in the order it goes on:
 * `taken`, held by the server; `waiting`, with the mod while Claude Code is busy with another turn;
 * `running`, in the turn that it started.
 */
export const PROGRESS = ["taken", "waiting", "running"] as const;
export type Progress = (typeof PROGRESS)[number];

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
export type Lines = { start: number; end: number; side?: Side; cell?: Cell };

/**
 * One comment or reply of a thread, under the id of the command that took it to the session: with
 * `progress`, where it stands, until the turn that it started ends; then with Claude Code's answer,
 * or `interrupted` where the user interrupted that turn. `interim` is Claude Code's quick word of
 * what it was busy with, said at once while the comment or reply waited, where it said one; it
 * stays once Claude Code's answer comes, and is never that answer. `handoff` is the sentence that
 * Claude Code ended its turn with, where it handed the comment or reply to a subagent, whose report
 * is then `answer`; it stays once the report comes.
 */
export type Exchange = {
  id: string;
  comment: string;
  progress?: Progress;
  interim?: string;
  handoff?: string;
  answer?: string;
  interrupted?: true;
};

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

/** Gives whether `value` is a line's number, counted from 1. */
function isLine(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

/** Gives whether `value` is a cell in the form of Cell. */
function isCell(value: unknown): value is Cell {
  return (
    isObject(value) &&
    isLine(value.column) &&
    typeof value.header === "string" &&
    typeof value.text === "string"
  );
}

// Whether lines from `start` to `end` may hold a cell: a cell lies on one line, its row's.
function holdsCell(start: number, end: number): boolean {
  return start === end;
}

/** Gives whether `value` is a side of the pull request's diff, or none. */
function isSideOrNone(value: unknown): value is Side | undefined {
  return value === undefined || SIDES.includes(value as never);
}

/**
 * Gives whether `value` is lines of a file: `start` and `end` lines, `end` no line before, a side
 * of the diff or none, and a cell as isCell takes it, or none, with `start` and `end` the same line
 * where it has one.
 */
export function isLines(value: unknown): value is Lines {
  return (
    isObject(value) &&
    isLine(value.start) &&
    isLine(value.end) &&
    value.end >= value.start &&
    isSideOrNone(value.side) &&
    (value.cell === undefined || (isCell(value.cell) && holdsCell(value.start, value.end)))
  );
}

/**
 * Gives the lines that a comment's parameters `start`, `end`, `side` and `cell` name, as the page
 * sends them, in the form of Lines, or undefined where all four are left out, as for the whole
 * file. Throws WrongMessage, naming what it accepts, where they name no lines as isLines takes them.
 */
export function linesIn(params: Record<string, unknown>): Lines | undefined {
  const { start, end, side, cell } = params;
  if (start === undefined && end === undefined && side === undefined && cell === undefined) {
    return undefined;
  }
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
  const lines: Lines = { start, end, ...(side !== undefined && { side }) };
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

// Whether a thread's `diff` and its lines go together, its lines as isLines takes them or none: no
// `diff` and lines on no side, or `diff` true, a path, and lines on a side.
function holdsDiff(value: Record<string, unknown>): boolean {
  const lines = value.lines as Lines | undefined;
  if (value.diff === undefined) return lines?.side === undefined;
  return (
    value.diff === true &&
    value.path !== undefined &&
    (lines === undefined || lines.side !== undefined)
  );
}

function isExchange(value: unknown): value is Exchange {
  return (
    isObject(value) &&
    isText(value.id) &&
    typeof value.comment === "string" &&
    (value.progress === undefined || PROGRESS.includes(value.progress as never)) &&
    (value.interim === undefined || typeof value.interim === "string") &&
    (value.handoff === undefined || typeof value.handoff === "string") &&
    (value.answer === undefined || typeof value.answer === "string") &&
    (value.interrupted === undefined || value.interrupted === true)
  );
}

/**
 * Gives whether `value` is a thread in the form of Thread, with an id that isn't empty, a path that
 * isn't empty or none, lines as isLines takes them or none, and none where it has no path, `diff`
 * true, with a path and lines on a side where it has lines, or none, with lines on no side, and
 * each of its exchanges in the form of Exchange.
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
