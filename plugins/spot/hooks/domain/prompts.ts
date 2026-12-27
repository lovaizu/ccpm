// What a worker and the main loop read of spot's page, and how a worker writes back to it.
import type { Comment, CommentParams, Reply } from "../../contract/commands";
import {
  placeParamsOf,
  type Cell,
  type PlaceParams,
  type Question,
  type Said,
  saidIn,
  type Thread,
} from "../../contract/thread";
import type { Spoken, Talk, Work } from "./workers";

/** A comment or reply of the page as its worker takes it, and what the main loop is `told` of it. */
export type Asked = Work & { where?: string; told: string } & (
    | { prompt: string }
    | { reply: string }
  );

// The header and the text are quoted as JSON quotes them, so that Claude Code finds the very cell
// on that line of the source.
function cellOf(cell: Cell): string {
  const column =
    cell.header === "" ? `column ${cell.column}` : `the column ${JSON.stringify(cell.header)}`;
  return cell.text === ""
    ? `, the empty cell in ${column}`
    : `, the cell in ${column} that reads ${JSON.stringify(cell.text)}`;
}

// The side of the pull request's diff is named, so that Claude Code counts the lines in that
// version of the file and takes the fix to the pull request. Also in the page's
// features/feedback/place.ts.
function linesOf({ diff, start, end, side, cell, jsonPath }: PlaceParams): string {
  if (start === undefined) return diff === true ? " in the pull request's diff" : "";
  return (
    (start === end ? `, line ${start}` : `, lines ${start}-${end}`) +
    (side === undefined ? "" : ` of the ${side} side of the pull request's diff`) +
    (cell === undefined ? "" : cellOf(cell)) +
    (jsonPath === undefined ? "" : `, the value at the JSON path ${jsonPath}`)
  );
}

// The file and its lines in words, as the thread lies there.
function whereOf(params: PlaceParams): string | undefined {
  return params.path === undefined ? undefined : `${params.path}${linesOf(params)}`;
}

function selectedOf({ text }: PlaceParams): string {
  return text === undefined
    ? ""
    : `\n\nThe text that the user selected on them:\n\n<selected>\n${text}\n</selected>`;
}

// agents/worker.md names `<seen>`.
function seenOf({ seen }: PlaceParams): string {
  return seen === undefined
    ? ""
    : `\n\nThe file around there as the user saw it, each line after its number:\n\n<seen>\n${seen}\n</seen>`;
}

function placeOfWork(params: CommentParams): { path?: string; where?: string } {
  const where = whereOf(params);
  return where === undefined ? {} : { path: params.path, where };
}

export function workOf(command: Comment | Reply): Asked {
  const { id, params } = command;
  const place = placeOfWork(params);
  // The worker reads the reply in the conversation where it took the comment, which names the file
  // and the lines, so the reply names neither. The engine gives it to the worker as the
  // coordinator's message, so it says whose words it carries. The main loop holds every thread, so
  // it's told the reply's.
  if (command.command === "reply") {
    return {
      id,
      thread: command.params.thread,
      ...place,
      reply: `The user's reply in the thread:\n\n${params.comment}`,
      told: `The user's reply on spot's page, in the thread on ${place.where ?? "no file"}:\n\n${params.comment}`,
    };
  }
  // The main loop is told the comment in the words that its worker is given.
  const prompt = `A comment from spot's page${place.where === undefined ? "" : ` on ${place.where}`}:${seenOf(params)}${selectedOf(params)}\n\n${params.comment}`;
  return { id, thread: id, ...place, prompt, told: prompt };
}

function questionWords({ question, options, multiSelect, recommended }: Question): string {
  const asked = multiSelect
    ? `On a card, any of whose options the user may pick: ${question}`
    : `On a card: ${question}`;
  const listed = options.map(
    ({ label, description }) =>
      `- ${label}${description === "" ? "" : `: ${description}`}${label === recommended ? " (recommended)" : ""}`,
  );
  return [asked, ...listed].join("\n");
}

function wordsOf(said: Said): string {
  return "text" in said ? said.text : said.questions.map(questionWords).join("\n\n");
}

function spokenIn(thread: Thread): Spoken[] {
  return thread.exchanges.flatMap((exchange) => [
    { key: exchange.id, words: `<user>\n${exchange.comment}\n</user>` },
    ...(exchange.messages ?? []).map(({ id, ...said }) => ({
      key: `${exchange.id}/${id}`,
      words: `<worker>\n${wordsOf(said)}\n</worker>`,
    })),
  ]);
}

export function talkOf(threads: Thread[]): Talk[] {
  return threads.map((thread) => ({ thread, spoken: spokenIn(thread) }));
}

function threadWords({ thread, spoken }: Talk): string {
  const params = placeParamsOf(thread);
  const resolved = thread.resolved === true ? ", resolved" : "";
  const talk = spoken.map(({ words }) => words).join("\n\n");
  return `<thread>\nOn ${whereOf(params) ?? "no file"}${resolved}.${selectedOf(params)}\n\n${talk}\n</thread>`;
}

// A thread whose talk the reader has all heard goes unsaid.
function reviewWords(review: Talk[]): string | undefined {
  const told = review.filter(({ spoken }) => spoken.length > 0);
  if (told.length === 0) return undefined;
  return `<review>\n${told.map(threadWords).join("\n\n")}\n</review>`;
}

/** What the main loop is told of the review as its conversation starts. */
export function reviewTold(review: Talk[]): string | undefined {
  const words = reviewWords(review);
  return words === undefined
    ? undefined
    : `What was said on spot's page in this working tree, each thread in the order it opened, its talk in the order said:\n\n${words}`;
}

export function withReview(prompt: string, review: Talk[]): string {
  const words = reviewWords(review);
  return words === undefined
    ? prompt
    : `What was said on spot's page before this comment, each thread in the order it opened, its talk in the order said:\n\n${words}\n\n${prompt}`;
}

export function withNews(reply: string, news: Talk[]): string {
  const words = reviewWords(news);
  return words === undefined
    ? reply
    : `What was said in spot's page's other threads since you last heard from the page:\n\n${words}\n\n${reply}`;
}

/** What the main loop is told of a worker's message, `where` absent for a thread on no file. */
export function messageTold(where: string | undefined, said: Said): string {
  return `spot's worker wrote in the thread on ${where ?? "no file"}:\n\n${wordsOf(said)}`;
}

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

export const THREAD_DESCRIPTION =
  "Writes to the thread of the comment that you work on, on spot's page, where the user reads it beside the file: `text`, your words, or `questions`, a card that the user picks from. Give one of the two.";

export const THREAD_INPUT = {
  type: "object",
  properties: {
    text: { type: "string" },
    questions: { type: "array", minItems: 1, items: QUESTION },
  },
  additionalProperties: false,
};

export function saidOf(input: Record<string, unknown>): Said {
  return saidIn(
    input,
    'the thread takes one of "text", your words, or "questions", a card for the user to pick from',
  );
}
