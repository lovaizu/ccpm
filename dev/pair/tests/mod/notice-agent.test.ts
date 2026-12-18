// The cases of hooks/notice-agent.ts, run by `claude plugin test`. Each body is a return marked
// TODO(rn@ccpm) until the first task of development fills it from its title; the kit has no skip.
import { test } from "claude-code/testing";

test('Given a mod that starts, when registerNoticeAgent runs, then the agent is registered once with name "notice-agent", model "sonnet", tools Read, Bash, Grep, and Glob, disallowedTools SendMessage, permissionMode that asks nothing, and a prompt that points to domain/notice-agent.md under $.plugin.root', () => {
  throw new Error("empty case 1 of notice-agent: the first task of development fills it");
});

test("Given three notices, when taskOf reads them, then it gives one line for each notice, as the script printed it, in the order given", () => {
  throw new Error("empty case 2 of notice-agent: the first task of development fills it");
});

test("Given no notice, when taskOf reads none, then it gives a task that says there are none, never an empty one", () => {
  throw new Error("empty case 3 of notice-agent: the first task of development fills it");
});
