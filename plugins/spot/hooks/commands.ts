// Which command of the page goes where in Claude Code: to the session as a prompt, to a plugin's
// agent, to one of Claude Code's slash commands, or to a script of scripts/, and what each is given.
import { isObject } from "../server/message";
import { linesIn, onDiffIn, type Cell } from "../server/thread";

/** A command's parameters, as the page sent them. */
export type Params = Record<string, unknown>;

/**
 * Where a command goes: `prompt` submits `text(params, id)` to the session, `id` being the
 * command's; `agent` spawns the agent `agent` on `text(params, id)`; `slash` runs Claude Code's
 * slash command `/<name>` with no arguments, as the user would type it, once the session is idle;
 * `script` runs `bun scripts/<script>.ts` with the parameters as JSON on its standard input, its
 * standard output, as JSON, being the result.
 */
export type Route =
  | { to: "prompt"; text: (params: Params, id: string) => string }
  | { to: "agent"; agent: string; text: (params: Params, id: string) => string }
  | { to: "slash"; name: string }
  | { to: "script"; script: string };

// How a cell of a table on the comment's line is named: by its column's header, or by its column's
// number where the header is empty, and by its text, each quoted as JSON quotes it, so that Claude
// Code finds the very cell on that line of the source.
function cellOf(cell: Cell): string {
  const column =
    cell.header === "" ? `column ${cell.column}` : `the column ${JSON.stringify(cell.header)}`;
  return cell.text === ""
    ? `, the empty cell in ${column}`
    : `, the cell in ${column} that reads ${JSON.stringify(cell.text)}`;
}

// How the lines of a comment or reply are named, with the side of the pull request's diff where
// they're on it, so that Claude Code counts them in that version of the file and takes the fix to
// the pull request, and with the cell of a table where it's on one, or, for the whole file, that
// it's on the pull request's diff where it is, so that Claude Code takes that fix to the pull
// request too, its parameters read as server/thread.ts reads them: also in the page's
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

// How the file of a comment or a reply is named, with its lines: `path`, its path from the
// repository's top, or nothing for a question on no file, which names no lines either.
function placeOf(kind: "comment" | "reply", params: Params): string {
  const { path } = params;
  if (path === undefined && linesIn(params) === undefined) return "";
  if (typeof path !== "string" || path === "") {
    throw new Error(`a ${kind}'s "path" must be the path of a file from the repository's top`);
  }
  return ` on ${path}${linesOf(params)}`;
}

// The prompt of a comment or a reply, its parameters as server/threads.ts gives them: the file's
// path from the repository's top, or none for a question on no file, `diff`, true where it's on the
// pull request's diff, its lines from `start` to `end`, counted from 1, or neither for the whole
// file, the `side` of the pull request's diff that they're on where they're lines of the diff, the
// `cell` of a table on that line where it's on one, and what the user wrote. The prompt names the
// command's id, by which the answer of the turn that it starts goes to its thread.
function promptText(kind: "comment" | "reply"): (params: Params, id: string) => string {
  return (params, id) => {
    const { comment } = params;
    const place = placeOf(kind, params);
    if (typeof comment !== "string" || comment.trim() === "") {
      throw new Error(`a ${kind}'s "comment" must be the text that the user wrote`);
    }
    return `A ${kind} from spot${place} (${id}):\n\n${comment.trim()}`;
  };
}

// Whether `value` is one comment or reply of a thread as server/threads.ts gives it in a reply's
// "earlier": what the user wrote, with Claude Code's answer where it came.
function isSaid(value: unknown): value is { comment: string; answer?: string } {
  return (
    isObject(value) &&
    typeof value.comment === "string" &&
    (value.answer === undefined || typeof value.answer === "string")
  );
}

// What the thread that a reply follows says before it, oldest first, from the reply's "earlier":
// each comment and reply, and Claude Code's answer where it came. Claude Code then reads the reply
// as one to that thread's question, whichever turn or subagent wrote the answers, and a reply such
// as "yes" answers what the thread last asked.
function earlierOf(params: Params): string {
  const { earlier } = params;
  if (!Array.isArray(earlier) || earlier.length === 0 || !earlier.every(isSaid)) {
    throw new Error(
      'a reply\'s "earlier" must be the comments and replies before it in its thread, oldest first, each { "comment": <text>, "answer"?: <text> }',
    );
  }
  const said = earlier.flatMap(({ comment, answer }) => [
    `<comment>\n${comment}\n</comment>`,
    ...(answer === undefined ? [] : [`<answer>\n${answer}\n</answer>`]),
  ]);
  return `\n\nThe thread that this reply follows reads so far, oldest first:\n\n${said.join("\n\n")}`;
}

// The prompt of a reply: that of promptText, then the thread before it.
function replyText(params: Params, id: string): string {
  return promptText("reply")(params, id) + earlierOf(params);
}

// The line with which promptText starts, and the id that it names.
const PROMPT_ID = /^A (?:comment|reply) from spot(?: on .+)? \(([0-9a-f-]{36})\):$/m;

const TABLE: Readonly<Record<string, Route>> = {
  tree: { to: "script", script: "tree" },
  file: { to: "script", script: "file" },
  keys: { to: "script", script: "keys" },
  pr: { to: "script", script: "pr" },
  diff: { to: "script", script: "diff" },
  comment: { to: "prompt", text: promptText("comment") },
  reply: { to: "prompt", text: replyText },
  compact: { to: "slash", name: "compact" },
  clear: { to: "slash", name: "clear" },
};

/** Gives the route of the command, or undefined where the table has none of that name. */
export function routeOf(command: string): Route | undefined {
  return Object.hasOwn(TABLE, command) ? TABLE[command] : undefined;
}

/**
 * Gives the id of the command whose comment or reply the prompt `text` is, as a turn's start
 * carries it, or undefined where the text is no such prompt.
 */
export function idOfPrompt(text: string): string | undefined {
  return PROMPT_ID.exec(text)?.[1];
}
