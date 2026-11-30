// Which command of the page goes where in Claude Code: to the session as a prompt, to a plugin's
// agent, or to a script of scripts/, and what each is given.

/** A command's parameters, as the page sent them. */
export type Params = Record<string, unknown>;

/**
 * Where a command goes: `prompt` submits `text(params)` to the session; `agent` spawns the agent
 * `agent` on `text(params)`; `script` runs `bun scripts/<script>.ts` with the parameters as JSON on
 * its standard input, its standard output, as JSON, being the result.
 */
export type Route =
  | { to: "prompt"; text: (params: Params) => string }
  | { to: "agent"; agent: string; text: (params: Params) => string }
  | { to: "script"; script: string };

function isLine(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

// The parameters of a comment, as the page's state/feedback.ts sends them: the file's path from the
// working folder, its lines from `start` to `end`, counted from 1, and what the user wrote.
function commentText(params: Params): string {
  const { path, start, end, comment } = params;
  if (typeof path !== "string" || path === "") {
    throw new Error('a comment\'s "path" must be the path of a file from the working folder');
  }
  if (!isLine(start) || !isLine(end)) {
    throw new Error('a comment\'s "start" and "end" must be line numbers, counted from 1');
  }
  if (end < start) throw new Error('a comment\'s "end" must be no line before its "start"');
  if (typeof comment !== "string" || comment.trim() === "") {
    throw new Error('a comment\'s "comment" must be the text that the user wrote');
  }
  // Also in the page's features/feedback/CommentForm.tsx, as it names the lines to the user.
  const lines = start === end ? `line ${start}` : `lines ${start}-${end}`;
  return `A comment from spot on ${path}, ${lines}:\n\n${comment.trim()}`;
}

const TABLE: Readonly<Record<string, Route>> = {
  tree: { to: "script", script: "tree" },
  file: { to: "script", script: "file" },
  keys: { to: "script", script: "keys" },
  comment: { to: "prompt", text: commentText },
};

/** Gives the route of the command, or undefined where the table has none of that name. */
export function routeOf(command: string): Route | undefined {
  return Object.hasOwn(TABLE, command) ? TABLE[command] : undefined;
}
