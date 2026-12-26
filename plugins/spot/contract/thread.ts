// What a thread, a message, a choice, a permission request, and a place hold, those that earlier
// versions of spot kept among them.
import * as v from "../packages/valibot.js";
import { fieldsOf, JsonObject, JsonRecord, parsed, Text, Words, WrongMessage } from "./message";

// In the order that a comment or reply goes on, as it never goes back.
export const STATES = ["waiting", "doing", "done"] as const;

export const State = v.picklist(STATES);

export type State = v.InferOutput<typeof State>;

export const CommandId = (what: string) => v.string(`${what}'s "id" must be a command's id`);

export const RequestId = (what: string) =>
  Text(`${what}'s "request" must be the id that the mod gave the request`);

export type Ending = { failed: string } | { stopped: true };

const Option = JsonObject({ label: Text(), description: v.string() });

const Question = v.pipe(
  JsonObject({
    question: Text(),
    header: v.string(),
    options: v.pipe(v.array(Option), v.nonEmpty()),
    multiSelect: v.boolean(),
    recommended: v.string(),
  }),
  v.check(({ options, recommended }) => options.some(({ label }) => label === recommended)),
);

export type Question = v.InferOutput<typeof Question>;

export const Questions = v.pipe(v.array(Question), v.nonEmpty());

export function questionsIn(value: unknown): Question[] {
  return parsed(
    Questions,
    value,
    'a card\'s "questions" must be a list of { "question": <text>, "header": <text>, "options": [{ "label": <text>, "description": <text> }, ...], "multiSelect": <true or false>, "recommended": <the label of one of its options> }, each with one option or more',
  );
}

/** What the user answers a permission request with, as Claude Code takes it. */
export const Decision = v.picklist(["allow", "deny"]);

export type Decision = v.InferOutput<typeof Decision>;

const REQUEST = { request: Text(), tool: Text(), input: JsonRecord() };

/** A request of Claude Code's to use a tool, under the id `request` that the mod gave it. */
export const PermissionRequest = JsonObject(REQUEST);

export type PermissionRequest = v.InferOutput<typeof PermissionRequest>;

/**
 * A card of a permission request: open while it has no `ended`; once ended, with the page's
 * `decision`, or none where the request was settled elsewhere, as in the terminal's dialog.
 */
export const PERMISSION = {
  ...REQUEST,
  decision: v.optional(Decision),
  ended: v.optional(v.literal(true)),
};

/** The server's answer to the wait on a permission request, with no decision where it has none. */
const PermissionAnswer = JsonObject({ decision: v.optional(Decision) });

export function permissionAnswerOf(value: unknown): v.InferOutput<typeof PermissionAnswer> {
  return parsed(PermissionAnswer, value);
}

/** The page's answer on a card of a permission request. */
export function permittedOf(value: unknown): { id: string; request: string; decision: Decision } {
  return fieldsOf(value, "a decision", {
    decision: v.message(Decision, 'a decision\'s "decision" must be "allow" or "deny"'),
    id: CommandId("a decision"),
    request: RequestId("a decision"),
  });
}

export type Said = { text: string } | { questions: Question[] };

const OnlyWords = v.object({ text: Words(), questions: v.optional(v.undefined()) });

const WordsOrCard = JsonObject({
  text: v.optional(v.unknown()),
  questions: v.optional(v.unknown()),
});

export function saidIn(value: unknown, message: string): Said {
  const { text, questions } = parsed(WordsOrCard, value, message);
  if (questions !== undefined && text === undefined) return { questions: questionsIn(questions) };
  return { text: parsed(OnlyWords, value, message).text };
}

const LINE =
  'a comment\'s "start" and "end" must be line numbers, counted from 1, or both left out for the whole file';
const SIDE =
  'a comment\'s "side" must be "old" for removed lines of the pull request\'s diff or "new" for its other lines, or left out for lines of a file';
const SELECTED =
  'a comment\'s "text" must be the text that the user selected on its lines, not empty, or left out';
const CELL =
  'a comment\'s "cell" must be { "column": <column, counted from 1>, "header": <text>, "text": <text> } on one line, "start" and "end" the same, or left out';
const JSON_PATH =
  "a comment's \"jsonPath\" must be the path in the JSON of the part of a JSON file that it's on, such as values[2], or left out";

const SEEN =
  'a comment\'s "seen" must be the numbered lines around its own as the user saw them, not empty, or left out';

const line = (message?: string) =>
  v.pipe(v.number(message), v.integer(message), v.minValue(1, message));

/** A cell of a table in a rendered Markdown file, its texts as the page shows them. */
const Cell = JsonObject({
  /** Counted from 1. */
  column: line(),
  header: v.string(),
  text: v.string(),
});

export type Cell = v.InferOutput<typeof Cell>;

/**
 * The lines a thread is on: with `side`, where they're lines of the pull request's diff, counted on
 * that side, `old`, the file where the branch left the pull request's base branch, which removed
 * lines are counted on, or `new`, the file in the working tree, which every other line of the diff
 * is counted on; with `cell`, where it's on one cell of the table's row that its one line holds;
 * with `jsonPath`, where it's on one part of a JSON file, which the lines hold; with `seen`, the
 * numbered lines around them as the user saw them, which find the part once a fix has moved it.
 */
export const Lines = v.pipe(
  JsonObject(
    {
      /** Counted from 1. */
      start: line(LINE),
      /** Counted from 1. */
      end: line(LINE),
      side: v.optional(v.picklist(["old", "new"], SIDE)),
      text: v.optional(Text(SELECTED)),
      cell: v.optional(v.message(Cell, CELL)),
      jsonPath: v.optional(Text(JSON_PATH)),
      seen: v.optional(Text(SEEN)),
    },
    LINE,
  ),
  v.check(
    ({ start, end }) => end >= start,
    'a comment\'s "end" must be no line before its "start"',
  ),
  // A cell lies on one line, its row's.
  v.check(({ start, end, cell }) => cell === undefined || start === end, CELL),
);

export type Lines = v.InferOutput<typeof Lines>;

/** The lines that a comment is on. */
export type LineRange = Lines;

export function linesIn(params: Record<string, unknown>): Lines | undefined {
  const { start, end, side, cell, text, jsonPath, seen } = params;
  if ([start, end, side, cell, text, jsonPath, seen].every((param) => param === undefined)) {
    return undefined;
  }
  return parsed(Lines, params);
}

const OnDiff = JsonObject({
  diff: v.optional(
    v.literal(
      true,
      "a comment's \"diff\" must be true for a comment on the pull request's diff, or left out for one on a file as it stands",
    ),
  ),
});

export function onDiffIn(params: Record<string, unknown>, lines: Lines | undefined): boolean {
  const onDiff = parsed(OnDiff, params).diff === true;
  if (lines !== undefined && (lines.side !== undefined) !== onDiff) {
    throw new WrongMessage(
      'a comment on lines of the pull request\'s diff must have "diff" true and the "side" of its lines, and a comment on lines of a file neither',
    );
  }
  return onDiff;
}

const FILE =
  "a comment's \"path\" must be the path of a file from the repository's top, or left out for a question on no file";

const NamedFile = JsonObject({ path: v.optional(Text(FILE)) });

/** Where a thread lies: a file, its diff or the file as it stands, and lines of it. */
export type Place = { path?: string; diff?: true; lines?: Lines };

export function placeIn(params: Record<string, unknown>): Place {
  const { path } = parsed(NamedFile, params);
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
  return { ...(path !== undefined && { path }), ...(diff && { diff }), ...(lines && { lines }) };
}

/** A place as a command's parameters name it, its lines' fields beside the rest. */
export type PlaceParams = { path?: string; diff?: true } & Partial<Lines>;

export function placeParamsOf({ path, diff, lines }: Place): PlaceParams {
  return { ...(path !== undefined && { path }), ...(diff !== undefined && { diff }), ...lines };
}

const Message = v.union([
  v.strictObject({ id: Text(), text: v.string() }),
  v.strictObject({ id: Text(), questions: Questions }),
]);

const count = v.pipe(v.number(), v.integer(), v.minValue(0));

// `after` keeps where the card came among its worker's messages, which a list of its own loses.
const PermissionCard = JsonObject({ ...PERMISSION, after: count });

const EXCHANGE = {
  id: Text(),
  comment: v.string(),
  state: State,
  messages: v.optional(v.array(Message)),
  permissions: v.optional(v.array(PermissionCard)),
  failed: v.optional(v.string()),
  stopped: v.optional(v.literal(true)),
};

const Exchange = JsonObject(EXCHANGE);

export type Exchange = v.InferOutput<typeof Exchange>;

export type Message = v.InferOutput<typeof Message>;

export type Permission = v.InferOutput<typeof PermissionCard>;

// The page may stop work that is still to come or under way.
export function isWorking(exchange: Exchange): boolean {
  return exchange.state !== "done";
}

// The page may send again a comment or reply whose work failed or was stopped.
export function isUnfinished(exchange: Exchange): boolean {
  return exchange.stopped === true || exchange.failed !== undefined;
}

const threadSchemaOf = <TExchange extends v.GenericSchema<unknown, Exchange>>(
  exchange: TExchange,
) =>
  v.pipe(
    JsonObject({
      id: Text(),
      path: v.optional(Text()),
      diff: v.optional(v.literal(true)),
      lines: v.optional(Lines),
      exchanges: v.array(exchange),
      resolved: v.optional(v.literal(true)),
    }),
    v.check(({ path, lines }) => path !== undefined || lines === undefined),
    // A diff is of a file, and lines on it lie on a side of it, as lines of a file lie on none.
    v.check(({ path, diff }) => diff === undefined || path !== undefined),
    v.check(
      ({ diff, lines }) => lines === undefined || (lines.side !== undefined) === (diff === true),
    ),
  );

/**
 * A thread on the lines `lines` of the file at `path`, from the repository's top, or on the whole
 * file where `lines` is absent, or a question on no file where `path` is absent too. With `diff`,
 * it's on the pull request's diff of the file, its lines each on their side of the diff; without,
 * on the file as it stands, its lines on no side. Its id is the id of the command of the comment
 * that opened it. With `resolved`, it has left the page, and its talk still holds for each later
 * comment.
 */
export const Thread = threadSchemaOf(Exchange);

export type Thread = v.InferOutput<typeof Thread>;

// The answer that spot 0.3.0 kept takes the exchange's id, so that the view's ids of what the user
// had seen still name it.
const ExchangeOfSpot030 = v.pipe(
  JsonObject({
    id: Text(),
    comment: v.string(),
    state: v.optional(v.undefined()),
    progress: v.optional(v.unknown()),
    answer: v.optional(v.unknown()),
    interrupted: v.optional(v.unknown()),
    failed: v.optional(v.string()),
  }),
  v.transform(({ id, comment, progress, answer, interrupted, failed }): Exchange => ({
    id,
    comment,
    state: progress === undefined ? "done" : "doing",
    ...(typeof answer === "string" && answer !== "" && { messages: [{ id, text: answer }] }),
    ...(failed !== undefined && { failed }),
    ...(interrupted === true && { stopped: true }),
  })),
);

/** Takes what spot 0.3.0 kept into this form too, so that the threads it kept still read. */
export const KeptThread = threadSchemaOf(v.union([Exchange, ExchangeOfSpot030]));

export function threadOf(value: unknown): Thread {
  return parsed(Thread, value);
}

export function threadsOf(value: unknown): Thread[] {
  return parsed(v.array(Thread, "threads must be a list of threads"), value);
}
