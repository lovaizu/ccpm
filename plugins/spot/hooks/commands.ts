// Which command of the page goes where in Claude Code, and what each is given.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed, Text, Words } from "../contract/message";
import { linesIn, onDiffIn, type Cell } from "../contract/thread";
import {
  type Completed,
  type Completion,
  namesCame,
  namesRequest,
  passageEnded,
  passagePartsOf,
  passageRequest,
} from "./domain/translation";
import type { Work } from "./workers";

/** A command's parameters, as the page sent them. */
export type Params = Record<string, unknown>;

/** A comment or reply of the page as its worker takes it, and what the main loop is `told` of it. */
export type Asked = Work &
  Partial<Pick<Place, "where">> & { told: string } & ({ prompt: string } | { reply: string });

/** `model` runs through the session's own client, which counts toward the session's cost. */
export type Route =
  | ModelRoute
  | { to: "worker"; work: (params: Params, id: string) => Asked }
  | { to: "slash"; name: string }
  | { to: "script"; script: string };

export type ModelRoute = {
  to: "model";
  request: (params: Params) => Completion;
  partsOf?: (params: Params) => (nextWritten: string) => unknown[];
  result: (completed: Completed, params: Params) => unknown;
};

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
function linesOf(params: Params): string {
  const lines = linesIn(params);
  if (lines === undefined) return onDiffIn(params, lines) ? " in the pull request's diff" : "";
  const { start, end, side, cell, jsonPath } = lines;
  return (
    (start === end ? `, line ${start}` : `, lines ${start}-${end}`) +
    (side === undefined ? "" : ` of the ${side} side of the pull request's diff`) +
    (cell === undefined ? "" : cellOf(cell)) +
    (jsonPath === undefined ? "" : `, the value at the JSON path ${jsonPath}`)
  );
}

type Kind = "comment" | "reply";

/** `where` names the file and its lines in words, as the thread lies there. */
export type Place = { path: string; where: string };

export function placeOf(kind: Kind, params: Params): Place | undefined {
  const file = `a ${kind}'s "path" must be the path of a file from the repository's top`;
  const isOnLines = linesIn(params) !== undefined;
  const { path } = parsed(
    JsonObject({ path: isOnLines ? Text(file) : v.optional(Text(file)) }, file),
    params,
  );
  return path === undefined ? undefined : { path, where: `${path}${linesOf(params)}` };
}

export function selectedOf(params: Params): string {
  const text = linesIn(params)?.text;
  return text === undefined
    ? ""
    : `\n\nThe text that the user selected on them:\n\n<selected>\n${text}\n</selected>`;
}

// agents/worker.md names `<seen>`.
function seenOf(params: Params): string {
  const seen = linesIn(params)?.seen;
  return seen === undefined
    ? ""
    : `\n\nThe file around there as the user saw it, each line after its number:\n\n<seen>\n${seen}\n</seen>`;
}

function commentOf(kind: Kind, params: Params): string {
  const wrote = `a ${kind}'s "comment" must be the text that the user wrote`;
  return parsed(JsonObject({ comment: Words(wrote) }, wrote), params).comment;
}

// The main loop is told the comment in the words that its worker is given.
function commentWork(params: Params, id: string): Asked {
  const place = placeOf("comment", params);
  const comment = commentOf("comment", params);
  const prompt = `A comment from spot's page${place === undefined ? "" : ` on ${place.where}`}:${seenOf(params)}${selectedOf(params)}\n\n${comment}`;
  return {
    id,
    thread: id,
    ...place,
    prompt,
    told: prompt,
  };
}

// The worker reads the reply in the conversation where it took the comment, which names the file
// and the lines, so the reply names neither. The engine gives it to the worker as the coordinator's
// message, so it says whose words it carries. The main loop holds every thread, so it's told the
// reply's.
function replyWork(params: Params, id: string): Asked {
  const place = placeOf("reply", params);
  const named = 'a reply\'s "thread" must be the id of its thread';
  const { thread } = parsed(JsonObject({ thread: Text(named) }, named), params);
  const reply = commentOf("reply", params);
  return {
    id,
    thread,
    ...place,
    reply: `The user's reply in the thread:\n\n${reply}`,
    told: `The user's reply on spot's page, in the thread on ${place?.where ?? "no file"}:\n\n${reply}`,
  };
}

const TABLE: Readonly<Record<string, Route>> = {
  tree: { to: "script", script: "tree" },
  file: { to: "script", script: "file" },
  keys: { to: "script", script: "keys" },
  pr: { to: "script", script: "pr" },
  diff: { to: "script", script: "diff" },
  passage: {
    to: "model",
    request: passageRequest,
    partsOf: passagePartsOf,
    result: passageEnded,
  },
  names: { to: "model", request: namesRequest, result: namesCame },
  comment: { to: "worker", work: commentWork },
  reply: { to: "worker", work: replyWork },
  compact: { to: "slash", name: "compact" },
  clear: { to: "slash", name: "clear" },
};

export function routeOf(command: string): Route | undefined {
  return Object.hasOwn(TABLE, command) ? TABLE[command] : undefined;
}
