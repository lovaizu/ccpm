// Which commands of pair's scripts only pairbell runs.
import type { ToolCallInput } from "claude-code";

// The wait and the watch run beside no other of their kind (single.py), so the model's own run of
// either would take the place of pairbell's, which is the one whose lines reach the notice agent.
const RESERVED = [/scripts\/sessions["']?\s+notice\s+wait\b/, /scripts\/ci["']?\s+pulls\s+watch\b/];

export function deniedWhy(call: ToolCallInput): string | undefined {
  if (call.tool !== "Bash" || typeof call.command !== "string") return undefined;
  if (!RESERVED.some((reserved) => reserved.test(String(call.command)))) return undefined;
  return "pairbell runs pair's wait and CI watch itself, and a second one would take their notices from pairbell: leave them to pairbell.";
}
