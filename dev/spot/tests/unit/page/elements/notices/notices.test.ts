import { notices } from "../../browser";
import { expect, test } from "bun:test";
import { showError } from "../../../../../src/elements/notices/notices";
import { thrown } from "../../../thrown";

test("Given an error of the page's own, when the page shows it, then a notification of the error's message shows", async () => {
  showError(new Error("spot: the server returned 500: boom"));
  expect(await notices()).toEqual([
    { type: "error", title: "spot: the server returned 500: boom" },
  ]);
});

test("Given something thrown that isn't an Error, when the page shows it, then it's thrown again and no notification shows", async () => {
  const before = (await notices()).length;
  expect<unknown>([thrown(() => showError("text")), (await notices()).length]).toEqual([
    { type: String, message: undefined },
    before,
  ]);
});
