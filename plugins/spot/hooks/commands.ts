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

const TABLE: Readonly<Record<string, Route>> = {
  // TODO: "tree", the script tree.ts, which gives the repository's files.
  // TODO: "file", the script file.ts, which gives the lines of one file of the repository.
  // TODO: "comment", a prompt to the session that names the file, its lines, and the comment.
};

/** Gives the route of the command, or undefined where the table has none of that name. */
export function routeOf(command: string): Route | undefined {
  return Object.hasOwn(TABLE, command) ? TABLE[command] : undefined;
}
