// Which command of the page goes where in Claude Code: to the session as a prompt, to a plugin's
// agent, to one of Claude Code's slash commands, or to a script of scripts/, and what each is given.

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

function isLine(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

// How the lines of a comment or reply are named: also in the page's features/feedback/place.ts.
function linesOf(start: unknown, end: unknown): string {
  if (start === undefined && end === undefined) return "";
  if (!isLine(start) || !isLine(end)) {
    throw new Error(
      'a comment\'s "start" and "end" must be line numbers, counted from 1, or both left out for the whole file',
    );
  }
  if (end < start) throw new Error('a comment\'s "end" must be no line before its "start"');
  return start === end ? `, line ${start}` : `, lines ${start}-${end}`;
}

// The prompt of a comment or a reply, its parameters as server/threads.ts gives them: the file's
// path from the repository's top, its lines from `start` to `end`, counted from 1, or neither for
// the whole file, and what the user wrote. The prompt names the command's id, by which the answer
// of the turn that it starts goes to its thread.
function promptText(kind: "comment" | "reply"): (params: Params, id: string) => string {
  return (params, id) => {
    const { path, start, end, comment } = params;
    if (typeof path !== "string" || path === "") {
      throw new Error(`a ${kind}'s "path" must be the path of a file from the repository's top`);
    }
    const lines = linesOf(start, end);
    if (typeof comment !== "string" || comment.trim() === "") {
      throw new Error(`a ${kind}'s "comment" must be the text that the user wrote`);
    }
    return `A ${kind} from spot on ${path}${lines} (${id}):\n\n${comment.trim()}`;
  };
}

// The line with which promptText starts, and the id that it names.
const PROMPT_ID = /^A (?:comment|reply) from spot on .+ \(([0-9a-f-]{36})\):$/m;

const TABLE: Readonly<Record<string, Route>> = {
  tree: { to: "script", script: "tree" },
  file: { to: "script", script: "file" },
  keys: { to: "script", script: "keys" },
  comment: { to: "prompt", text: promptText("comment") },
  reply: { to: "prompt", text: promptText("reply") },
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
