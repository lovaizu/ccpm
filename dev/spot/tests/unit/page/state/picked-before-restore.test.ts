import { asked } from "../browser";
import { mountAt } from "../router";
import { expect, test } from "bun:test";
import { useKeptPick } from "../../../../src/state/picked";
import { keptView } from "../../../../src/state/view";

test("Given a page that hasn't where the user stands from the server, when its address names a file, then the kept pick waits and keeps nothing", async () => {
  const history = await mountAt("/?path=a.md", useKeptPick);
  expect([history.get(), keptView(), asked]).toEqual(["/?path=a.md", { seen: [] }, []]);
});
