// Which commands of pair's scripts only bell runs: the wait, the CI watch, and the notice agent's.
import type { ToolCallInput } from "claude-code";

// The wait and the watch run beside no other of their kind (single.py), so the model's own run of
// either would take the place of bell's, which is the one whose lines reach the notice agent; and
// the notice agent's own commands move its session, which only bell's look at its turn may do.
const RESERVED = [
  /scripts\/sessions["']?\s+notice\s+wait\b/,
  /scripts\/ci["']?\s+pulls\s+watch\b/,
  /scripts\/sessions["']?\s+notice-agent\s+(give|turn|stop)\b/,
];

export function deniedWhy(call: ToolCallInput): string | undefined {
  if (call.tool !== "Bash" || typeof call.command !== "string") return undefined;
  if (!RESERVED.some((reserved) => reserved.test(String(call.command)))) return undefined;
  return "bell runs pair's wait, CI watch, and notice agent's commands itself, and a second run would take their notices or their session from bell: leave them to bell.";
}
