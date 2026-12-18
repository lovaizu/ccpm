// The cases of hooks/reserved.ts, run by `claude plugin test`.
import { expect, test } from "claude-code/testing";
import { deniedWhy } from "../../../../plugins/pair/hooks/reserved";

const ROOT = "/home/user/.claude/plugins/cache/ccpm/pair/0.2.0";
const bash = (command: string) => ({ tool: "Bash", tool_use_id: "t1", command });

test('Given a Bash call that runs "python3 <root>/domain/scripts/sessions notice wait", when deniedWhy reads it, then it gives a reason that names bell', () => {
  const why = deniedWhy(bash(`python3 ${ROOT}/domain/scripts/sessions notice wait`));
  expect(why).toContain("bell");
});

test('Given a Bash call whose command quotes the path of "sessions notice wait" or of "ci pulls watch", when deniedWhy reads it, then it gives a reason that names bell', () => {
  expect(deniedWhy(bash(`python3 "${ROOT}/domain/scripts/sessions" notice wait`))).toContain(
    "bell",
  );
  expect(deniedWhy(bash(`python3 '${ROOT}/domain/scripts/ci' pulls watch o/r`))).toContain("bell");
});

test('Given a Bash call that runs "sessions notice-agent give", "turn", or "stop", quoted or not, when deniedWhy reads it, then it gives a reason that names bell', () => {
  for (const verb of ["give /work", "turn", "stop"]) {
    expect(
      deniedWhy(bash(`python3 ${ROOT}/domain/scripts/sessions notice-agent ${verb}`)),
    ).toContain("bell");
  }
  expect(deniedWhy(bash(`python3 "${ROOT}/domain/scripts/sessions" notice-agent turn`))).toContain(
    "bell",
  );
});

test('Given a Bash call that runs "sessions session say", "sessions notice list", or "ci pulls" with another verb, when deniedWhy reads it, then it gives undefined', () => {
  for (const command of [
    `python3 ${ROOT}/domain/scripts/sessions session say o/r feat-x`,
    `python3 ${ROOT}/domain/scripts/sessions notice list`,
    `python3 ${ROOT}/domain/scripts/ci pulls`,
  ]) {
    expect(deniedWhy(bash(command))).toBeUndefined();
  }
});

test('Given a call of a tool other than Bash whose input holds "sessions notice wait", when deniedWhy reads it, then it gives undefined', () => {
  const call = { tool: "Grep", tool_use_id: "t1", pattern: "sessions notice wait" };
  expect(deniedWhy(call)).toBeUndefined();
});
