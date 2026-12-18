// The case of hooks/scripts.ts that needs an agent's id, which Claude Code's test kit gives no
// plugin, run by `bun test`; the others are in dev/pair/tests/mod/scripts.test.ts.
import { expect, test } from "bun:test";
import { handoverOf } from "../../../../plugins/pair/hooks/handover";
import { scriptsOf } from "../../../../plugins/pair/hooks/scripts";
import { fakeEngine } from "./fake";

test('Given two ids, when raiseOpen runs, then it runs "sessions notice raise-open" with the two ids as arguments, and resolves on exit 0', async () => {
  const fake = fakeEngine();
  const handover = handoverOf(fake.engine);
  const scripts = scriptsOf(fake.engine);
  await handover.give({ id: "a", line: "a" });
  fake.sendAnswer = () => {
    throw new Error("the send failed");
  };
  const given = await handover.give({ id: "b", line: "b" });
  if (given.isGiven) throw new Error("the second send was to fail");
  await scripts.raiseOpen(given.leftIds);
  const [run] = fake.ranOf("sessions notice raise-open a b");
  expect(run?.args).toEqual(["notice", "raise-open", "a", "b"]);
});
