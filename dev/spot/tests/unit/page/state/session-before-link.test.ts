import "../browser";
import { expect, test } from "bun:test";
import { link } from "../../../../src/state/commands";
import { session, version } from "../../../../src/state/session";

test("Given a page before its link stands, when it's asked, then the link is being made and there's no session and no version", () => {
  expect([link(), session(), version()]).toEqual(["connecting", undefined, undefined]);
});
