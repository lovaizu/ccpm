import { expect, test } from "bun:test";
import { PermissionWaits } from "../../../../../../plugins/spot/server/domain/permissionWaits";

test("Given a wait on a request, when it's settled with a decision, then the wait gives it, and a later settling does nothing", async () => {
  const waits = new PermissionWaits();
  const waited = waits.decisionOn("p1");
  waits.settle("p1", "allow");
  waits.settle("p1", "deny");
  expect(await waited).toBe("allow");
});

test("Given a wait on a request, when it's settled with no decision, then the wait gives none", async () => {
  const waits = new PermissionWaits();
  const waited = waits.decisionOn("p1");
  waits.settle("p1");
  expect(await waited).toBeUndefined();
});
