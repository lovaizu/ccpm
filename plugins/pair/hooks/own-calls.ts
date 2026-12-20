// Which tool calls are pair's own, whose rows the user's conversation doesn't hold.
import type { Engine } from "./kinds";
import { QUIET_TOOLS } from "./tool-names";

export type Call = { tool: string; tool_use_id?: string };
export type Marked = Set<string>;

export const newMarked = (): Marked => new Set();

const LEADING_ASSIGNMENTS = /^(?:[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S*)\s+)+/;

function runsScriptIn(command: string, scriptsDir: string): boolean {
  const words = command.replace(LEADING_ASSIGNMENTS, "").split(/\s+/);
  return (
    words[0] === "python3" &&
    words.some((word) => word.replace(/^["']/, "").startsWith(`${scriptsDir}/`))
  );
}

export function isOwn(marked: Marked, call: Call): boolean {
  return (
    QUIET_TOOLS.includes(call.tool) ||
    (call.tool_use_id !== undefined && marked.has(call.tool_use_id))
  );
}

export function isEveryOwn(marked: Marked, calls: ReadonlyArray<Call>): boolean {
  return calls.length > 0 && calls.every((call) => isOwn(marked, call));
}

export async function mark(
  $: Engine,
  marked: Marked,
  call: { tool: string; tool_use_id: string; [argument: string]: unknown },
): Promise<void> {
  if (call.tool === "Bash" && typeof call.command === "string") {
    if (runsScriptIn(call.command.trim(), `${$.plugin.root}/domain/scripts`))
      marked.add(call.tool_use_id);
  } else if (call.tool === "Read" && typeof call.file_path === "string") {
    const data = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA;
    const isInData = data !== undefined && data !== "" && call.file_path.startsWith(`${data}/`);
    if (isInData || call.file_path.startsWith(`${$.plugin.root}/`)) marked.add(call.tool_use_id);
  }
}
