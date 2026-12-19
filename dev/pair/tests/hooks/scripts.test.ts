// The cases of hooks/scripts.ts that call the notice agent's commands, run by `bun test`; the
// others are in dev/pair/tests/mod/scripts.test.ts.
import { expect, test } from "bun:test";
import { scriptsOf } from "../../../../plugins/pair/hooks/scripts";
import { fakeEngine } from "./fake";

test('Given two ids, when raiseOpen runs, then it runs "sessions notice raise-open" with the two ids as arguments, and resolves on exit 0', async () => {
  const fake = fakeEngine();
  await scriptsOf(fake.engine).raiseOpen(["a", "b"]);
  const [run] = fake.ranOf("sessions notice raise-open a b");
  expect(run?.args).toEqual(["notice", "raise-open", "a", "b"]);
});

test("Given two notice lines, when agentGive runs, then it runs the give of the notice agent with the session's folder as its argument and the two lines on stdin, one for each line", async () => {
  const fake = fakeEngine();
  await scriptsOf(fake.engine).agentGive(['{"id":"1"}', '{"id":"2"}']);
  const [run] = fake.ranOf("sessions notice-agent give /work");
  expect(run?.stdin).toBe('{"id":"1"}\n{"id":"2"}');
});

test("Given the script refusing with exit 1 saying the turn runs, when agentGive runs, then it rejects with the script's words", async () => {
  const fake = fakeEngine();
  fake.fail("sessions notice-agent give /work", 1, "the notice agent's turn runs");
  const given = scriptsOf(fake.engine).agentGive(['{"id":"1"}']);
  await expect(given).rejects.toThrow("the notice agent's turn runs");
});

test("Given the script printing the notice agent's turn, when agentTurn runs, then it resolves that turn", async () => {
  const fake = fakeEngine();
  fake.print("sessions notice-agent turn", JSON.stringify({ state: "ended", ends: 2 }));
  expect(await scriptsOf(fake.engine).agentTurn()).toEqual({
    state: "ended",
    ends: 2,
  });
});

test("Given the script printing a line that is no turn, when agentTurn runs, then it rejects naming the line", async () => {
  const fake = fakeEngine();
  fake.print("sessions notice-agent turn", "not a turn");
  const turn = scriptsOf(fake.engine).agentTurn();
  await expect(turn).rejects.toThrow("not a turn");
});

test('Given a notice agent, when agentStop runs, then it runs "sessions notice-agent stop"', async () => {
  const fake = fakeEngine();
  await scriptsOf(fake.engine).agentStop();
  expect(fake.ranOf("sessions notice-agent stop")).toHaveLength(1);
});

test('Given the language setting "ja" and a script that exits 2 and says nothing, when agentTurn runs, then it rejects in Japanese with the command and the code', async () => {
  const fake = fakeEngine();
  fake.language = "ja";
  fake.fail("sessions notice-agent turn", 2, "");
  await expect(scriptsOf(fake.engine).agentTurn()).rejects.toThrow(
    "sessions notice-agent turn が終了コード 2 で終わり、何も出力しませんでした",
  );
});

test("Given no language setting and a script that exits 2 and says nothing, when agentTurn runs, then it rejects in English with the command and the code", async () => {
  const fake = fakeEngine();
  fake.fail("sessions notice-agent turn", 2, "");
  await expect(scriptsOf(fake.engine).agentTurn()).rejects.toThrow(
    "sessions notice-agent turn ended with exit 2 and said nothing",
  );
});
