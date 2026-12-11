// Which command of the page goes where in Claude Code: to a worker, to one of Claude Code's slash
// commands, to a script of scripts/, or to a model, and what each is given.
import { isText } from "../server/message";
import { linesIn, onDiffIn, type Cell } from "../server/thread";
import { type Completed, type Completion, translatedOf, translateRequest } from "./translate";
import type { Work } from "./workers";

/** A command's parameters, as the page sent them. */
export type Params = Record<string, unknown>;

/**
 * A comment or reply of the page as its worker takes it: with `prompt`, a comment's, which a new
 * worker starts on, or with `reply`, which goes to the worker of its thread.
 */
export type Asked = Work & ({ prompt: string } | { reply: string });

/**
 * Where a command goes: `worker` gives `work(params, id)`, `id` being the command's, to a worker,
 * `work` throwing Error, naming what it takes, for parameters in another form; `slash` runs Claude
 * Code's slash command `/<name>` with no arguments, as the user would type it, once the session is
 * idle; `script` runs `bun scripts/<script>.ts` with the parameters as JSON on its standard input,
 * its standard output, as JSON, being the result; `model` runs one completion of `request(params)`
 * through the session's own client, which counts toward the session's cost, `result` of its reply
 * being the result.
 */
export type Route =
  | { to: "worker"; work: (params: Params, id: string) => Asked }
  | { to: "slash"; name: string }
  | { to: "script"; script: string }
  | {
      to: "model";
      request: (params: Params) => Completion;
      result: (completed: Completed) => unknown;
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
  const { start, end, side, cell } = lines;
  return (
    (start === end ? `, line ${start}` : `, lines ${start}-${end}`) +
    (side === undefined ? "" : ` of the ${side} side of the pull request's diff`) +
    (cell === undefined ? "" : cellOf(cell))
  );
}

function placeOf(kind: "comment" | "reply", params: Params): string {
  const { path } = params;
  if (path === undefined && linesIn(params) === undefined) return "";
  if (typeof path !== "string" || path === "") {
    throw new Error(`a ${kind}'s "path" must be the path of a file from the repository's top`);
  }
  return ` on ${path}${linesOf(params)}`;
}

// The selected text goes after the first line, which names the file and the lines.
function selectedOf(params: Params): string {
  const text = linesIn(params)?.text;
  return text === undefined
    ? ""
    : `\n\nThe text that the user selected on them:\n\n<selected>\n${text}\n</selected>`;
}

function commentOf(kind: "comment" | "reply", params: Params): string {
  const { comment } = params;
  if (typeof comment !== "string" || comment.trim() === "") {
    throw new Error(`a ${kind}'s "comment" must be the text that the user wrote`);
  }
  return comment.trim();
}

function fileOf(kind: "comment" | "reply", params: Params): { path?: string; place: string } {
  const place = placeOf(kind, params);
  return place === "" ? { place } : { path: params.path as string, place };
}

function commentWork(params: Params, id: string): Asked {
  const { path, place } = fileOf("comment", params);
  const comment = commentOf("comment", params);
  return {
    id,
    thread: id,
    ...(path !== undefined && { path }),
    prompt: `A comment from spot's page${place}:${selectedOf(params)}\n\n${comment}`,
  };
}

// The worker reads the reply in the conversation where it took the comment, which names the file
// and the lines, so the reply names neither. The engine gives it to the worker as the coordinator's
// message, so it says whose words it carries.
function replyWork(params: Params, id: string): Asked {
  const { path } = fileOf("reply", params);
  const { thread } = params;
  if (!isText(thread)) throw new Error('a reply\'s "thread" must be the id of its thread');
  return {
    id,
    thread,
    ...(path !== undefined && { path }),
    reply: `The user's reply in the thread:\n\n${commentOf("reply", params)}`,
  };
}

const TABLE: Readonly<Record<string, Route>> = {
  tree: { to: "script", script: "tree" },
  file: { to: "script", script: "file" },
  keys: { to: "script", script: "keys" },
  pr: { to: "script", script: "pr" },
  diff: { to: "script", script: "diff" },
  translate: { to: "model", request: translateRequest, result: translatedOf },
  comment: { to: "worker", work: commentWork },
  reply: { to: "worker", work: replyWork },
  compact: { to: "slash", name: "compact" },
  clear: { to: "slash", name: "clear" },
};

/** Gives the route of the command, or undefined where the table has none of that name. */
export function routeOf(command: string): Route | undefined {
  return Object.hasOwn(TABLE, command) ? TABLE[command] : undefined;
}
