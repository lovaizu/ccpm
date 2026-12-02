import { asked, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { keepWidth, widthOf } from "../../../../src/state/preferences";

test("Given a page that hasn't the preferences the server kept, when the user picks a width, then the page uses it and the server is told nothing", async () => {
  asked.length = 0;
  keepWidth("files", 200);
  flush();
  await settle();
  expect([widthOf("files"), widthOf("lane"), asked]).toEqual([200, undefined, []]);
});
