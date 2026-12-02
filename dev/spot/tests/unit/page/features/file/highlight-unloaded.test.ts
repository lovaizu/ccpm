import { settle } from "../../browser";
import { expect, mock, test } from "bun:test";
import { createRoot, flush } from "solid-js";
import chromium from "../../recorded/chromium-159.json";

// The grammar's module, which the browser fails to import once the server has stopped.
mock.module("shiki/langs/diff.mjs", () => {
  const error = chromium.errors["a module of the page imported with the server stopped"];
  throw new TypeError(error.message);
});

test("Given the server stopped before a grammar loads, when a file in its language opens, then its lines show plain, with nothing thrown", async () => {
  const { useRuns } = await import("../../../../../src/features/file/highlight");
  const runs = createRoot(() =>
    useRuns(
      () => "a.diff",
      () => ["+a"],
    ),
  );
  flush();
  await settle();
  await settle();
  expect(runs(0, "+a")).toBeUndefined();
});
