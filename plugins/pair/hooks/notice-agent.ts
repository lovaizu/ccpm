// The notice agent's definition and the task it is started with.
import type { Engine, Notice } from "./kinds";

export const NOTICE_AGENT = "pair:notice-agent";

export async function registerNoticeAgent($: Engine): Promise<void> {
  const root = $.plugin.root;
  await $.agent.register({
    name: "notice-agent",
    description:
      "pair's own, started by pairbell alone with notices: settles each by the user's values or raises it as a point in their terms, and ends once none is open.",
    prompt: `pair's folder is ${root}. Your part is in ${root}/domain/notice-agent.md: read it whole with the Read tool first, then carry it out with what you're given.`,
    model: "sonnet",
    tools: ["Read", "Bash", "Grep", "Glob"],
    disallowedTools: ["SendMessage"],
    permissionMode: "bypassPermissions",
  });
}

export function taskOf(notices: Notice[]): string {
  if (notices.length === 0) return "There are no notices to settle.";
  return notices.map((notice) => notice.line).join("\n");
}
