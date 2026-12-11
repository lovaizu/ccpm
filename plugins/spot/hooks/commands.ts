// Which command of the page goes where in Claude Code: to the session as a prompt, to a plugin's
// agent, to one of Claude Code's slash commands, to a script of scripts/, or to a model, and what
// each is given.
import { isObject } from "../server/message";
import { linesIn, onDiffIn, type Cell } from "../server/thread";
import { type Completed, type Completion, translatedOf, translateRequest } from "./translate";

/** A command's parameters, as the page sent them. */
export type Params = Record<string, unknown>;

/**
 * Where a command goes: `prompt` submits `text(params, id)` to the session, `id` being the
 * command's; `agent` spawns the agent `agent` on `text(params, id)`; `slash` runs Claude Code's
 * slash command `/<name>` with no arguments, as the user would type it, once the session is idle;
 * `script` runs `bun scripts/<script>.ts` with the parameters as JSON on its standard input, its
 * standard output, as JSON, being the result; `model` runs one completion of `request(params)`
 * through the session's own client, which counts toward the session's cost, `result` of its reply
 * being the result.
 */
export type Route =
  | { to: "prompt"; text: (params: Params, id: string) => string }
  | { to: "agent"; agent: string; text: (params: Params, id: string) => string }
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

// The selected text goes after the first line, as PROMPT_ID matches that line whole, so that no
// newline in the text hides the command's id.
function selectedOf(params: Params): string {
  const text = linesIn(params)?.text;
  return text === undefined
    ? ""
    : `\n\nThe text that the user selected on them:\n\n<selected>\n${text}\n</selected>`;
}

// The prompt names the command's id, by which the answer of the turn that it starts goes to its
// thread.
function promptText(kind: "comment" | "reply"): (params: Params, id: string) => string {
  return (params, id) => {
    const { comment } = params;
    const place = placeOf(kind, params);
    if (typeof comment !== "string" || comment.trim() === "") {
      throw new Error(`a ${kind}'s "comment" must be the text that the user wrote`);
    }
    return `A ${kind} from spot${place} (${id}):${selectedOf(params)}\n\n${comment.trim()}`;
  };
}

/**
 * Gives the prompt that a subagent starts with on `prompt`, the task that an Agent call gives it
 * for a comment of the page, with the fact that the user waits on the page for its report.
 */
export function taskText(prompt: string): string {
  return `${prompt}\n\nThe user is waiting on spot's page for your report, and reads its result in the thread of their comment. Any work that you do before you report, such as the repository's checks, a commit, or a push, delays that result.`;
}

function isSaid(value: unknown): value is { comment: string; answer?: string } {
  return (
    isObject(value) &&
    typeof value.comment === "string" &&
    (value.answer === undefined || typeof value.answer === "string")
  );
}

// Claude Code reads the reply as one to its thread's question, whichever turn or subagent wrote the
// answers, so that a reply such as "yes" answers what the thread last asked.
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

function replyText(params: Params, id: string): string {
  return promptText("reply")(params, id) + earlierOf(params);
}

// The line with which promptText or reportText starts, and the id that it names.
const PROMPT_ID =
  /^(?:A (?:comment|reply) from spot(?: on .+)?|A subagent's report on a comment from spot) \(([0-9a-f-]{36})\):$/m;

/**
 * Gives the prompt that brings the session `report`, the report of a subagent that works on the
 * page's prompt `prompt`, of the command `id`, with that prompt, so that the session writes the
 * comment's answer from it. idOfPrompt gives `id` back from it.
 */
export function reportText(id: string, prompt: string, report: string): string {
  return `A subagent's report on a comment from spot (${id}):\n\n<report>\n${report}\n</report>\n\nThe comment that it works on:\n\n<comment>\n${prompt}\n</comment>`;
}

const TABLE: Readonly<Record<string, Route>> = {
  tree: { to: "script", script: "tree" },
  file: { to: "script", script: "file" },
  keys: { to: "script", script: "keys" },
  pr: { to: "script", script: "pr" },
  diff: { to: "script", script: "diff" },
  translate: { to: "model", request: translateRequest, result: translatedOf },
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
 * Gives the id of the command whose comment or reply the prompt `text` is, or whose subagent's
 * report it brings, as a turn's start carries it, or undefined where the text is no such prompt.
 */
export function idOfPrompt(text: string): string | undefined {
  return PROMPT_ID.exec(text)?.[1];
}
