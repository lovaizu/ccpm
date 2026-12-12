import { asked, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { keepWidthPx, widthPxOf } from "../../../../src/state/preferences";

test("Given a page that hasn't the preferences the server kept, when the user picks a width, then the page uses it and the server is told nothing", async () => {
  keepWidthPx("files", 200);
  flush();
  await settle();
  expect([widthPxOf("files"), widthPxOf("lane"), asked]).toEqual([200, undefined, []]);
});
