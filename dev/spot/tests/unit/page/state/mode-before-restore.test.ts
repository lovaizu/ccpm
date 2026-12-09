import { asked } from "../browser";
import { mountAt } from "../router";
import { expect, test } from "bun:test";
import { useKeptMode } from "../../../../src/state/mode";
import { keptView } from "../../../../src/state/view";

test("Given a page that hasn't where the user stands from the server, when its address names PR, then the kept mode waits and keeps nothing", async () => {
  const history = await mountAt("/?mode=pr", useKeptMode);
  expect([history.get(), keptView(), asked]).toEqual(["/?mode=pr", { seen: [] }, []]);
});
