import * as v from "../packages/valibot.js";
import {
  eitherOf,
  fieldsOf,
  JsonObject,
  JsonRecord,
  parsed,
  Text,
  Words,
  WrongMessage,
} from "./message";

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

export const Decision = v.picklist(["allow", "deny"]);

export type Decision = v.InferOutput<typeof Decision>;

const REQUEST = { request: Text(), tool: Text(), input: JsonRecord() };

export const PermissionRequest = JsonObject(REQUEST);

export type PermissionRequest = v.InferOutput<typeof PermissionRequest>;

export const PERMISSION = {
  ...REQUEST,
  decision: v.optional(Decision),
  ended: v.optional(v.literal(true)),
};

const PermissionAnswer = JsonObject({ decision: v.optional(Decision) });

export function permissionAnswerOf(value: unknown): v.InferOutput<typeof PermissionAnswer> {
  return parsed(PermissionAnswer, value);
}

export function permittedOf(value: unknown): { id: string; request: string; decision: Decision } {
  return fieldsOf(value, "a decision", {
    decision: v.message(Decision, `a decision's "decision" must be ${eitherOf(Decision.options)}`),
    id: CommandId("a decision"),
    request: RequestId("a decision"),
  });
}

export type Said = { text: string } | { questions: Question[] };

const OPTION = {
  type: "object",
  properties: { label: { type: "string" }, description: { type: "string" } },
  required: ["label", "description"],
  additionalProperties: false,
};

const QUESTION = {
  type: "object",
  properties: {
    question: { type: "string" },
    header: { type: "string", description: "A short tag of the question." },
    options: { type: "array", minItems: 1, items: OPTION },
    multiSelect: { type: "boolean", description: "Whether the user may pick several options." },
    recommended: { type: "string", description: "The label of the option that you recommend." },
  },
  required: ["question", "header", "options", "multiSelect", "recommended"],
  additionalProperties: false,
};

export const SAID_SCHEMA = {
  type: "object",
  properties: {
    text: { type: "string" },
    questions: { type: "array", minItems: 1, items: QUESTION },
  },
  additionalProperties: false,
};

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

const numberFrom1 = (message?: string) =>
  v.pipe(v.number(message), v.integer(message), v.minValue(1, message));

const Cell = JsonObject({
  column: numberFrom1(),
  header: v.string(),
  text: v.string(),
});

export type Cell = v.InferOutput<typeof Cell>;

const LINE_RANGE = {
  start: numberFrom1(LINE),
  end: numberFrom1(LINE),
  side: v.optional(v.picklist(["old", "new"], SIDE)),
  text: v.optional(Text(SELECTED)),
  cell: v.optional(v.message(Cell, CELL)),
  jsonPath: v.optional(Text(JSON_PATH)),
  seen: v.optional(Text(SEEN)),
};

export const LineRange = v.pipe(
  JsonObject(LINE_RANGE, LINE),
  v.check(
    ({ start, end }) => end >= start,
    'a comment\'s "end" must be no line before its "start"',
  ),
  v.check(({ start, end, cell }) => cell === undefined || start === end, CELL),
);

export type LineRange = v.InferOutput<typeof LineRange>;

export function linesIn(params: Record<string, unknown>): LineRange | undefined {
  if (Object.keys(LINE_RANGE).every((field) => params[field] === undefined)) return undefined;
  return parsed(LineRange, params);
}

const OnDiff = JsonObject({
  diff: v.optional(
    v.literal(
      true,
      "a comment's \"diff\" must be true for a comment on the pull request's diff, or left out for one on a file as it stands",
    ),
  ),
});

function hasSideAsItsDiffSays(lines: LineRange, onDiff: boolean): boolean {
  return (lines.side !== undefined) === onDiff;
}

export function onDiffIn(params: Record<string, unknown>, lines: LineRange | undefined): boolean {
  const onDiff = parsed(OnDiff, params).diff === true;
  if (lines !== undefined && !hasSideAsItsDiffSays(lines, onDiff)) {
    throw new WrongMessage(
      'a comment on lines of the pull request\'s diff must have "diff" true and the "side" of its lines, and a comment on lines of a file neither',
    );
  }
  return onDiff;
}

const FILE =
  "a comment's \"path\" must be the path of a file from the repository's top, or left out for a question on no file";

const NamedFile = JsonObject({ path: v.optional(Text(FILE)) });

export type Place = { path?: string; diff?: true; lines?: LineRange };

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

export type PlaceParams = { path?: string; diff?: true } & Partial<LineRange>;

export function placeParamsOf({ path, diff, lines }: Place): PlaceParams {
  return { ...(path !== undefined && { path }), ...(diff !== undefined && { diff }), ...lines };
}

const Message = v.union([
  v.strictObject({ id: Text(), text: v.string() }),
  v.strictObject({ id: Text(), questions: Questions }),
]);

const messagesBefore = v.pipe(v.number(), v.integer(), v.minValue(0));

const PermissionCard = JsonObject({ ...PERMISSION, after: messagesBefore });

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

export function isWorking(exchange: Exchange): boolean {
  return exchange.state !== "done";
}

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
      lines: v.optional(LineRange),
      exchanges: v.array(exchange),
      resolved: v.optional(v.literal(true)),
    }),
    v.check(({ path, lines }) => path !== undefined || lines === undefined),
    v.check(({ path, diff }) => diff === undefined || path !== undefined),
    v.check(({ diff, lines }) => lines === undefined || hasSideAsItsDiffSays(lines, diff === true)),
  );

export const Thread = threadSchemaOf(Exchange);

export type Thread = v.InferOutput<typeof Thread>;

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

export const KeptThread = threadSchemaOf(v.union([Exchange, ExchangeOfSpot030]));

export function threadOf(value: unknown): Thread {
  return parsed(Thread, value);
}

export function threadsOf(value: unknown): Thread[] {
  return parsed(v.array(Thread, "threads must be a list of threads"), value);
}
