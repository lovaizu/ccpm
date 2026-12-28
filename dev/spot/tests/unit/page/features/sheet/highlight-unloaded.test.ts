import { settle } from "../../browser";
import { expect, mock, test } from "bun:test";
import { createRoot, flush } from "solid-js";
import chromium from "../../recorded/chromium-160.json";

mock.module("shiki/langs/diff.mjs", () => {
  const error = chromium.errors["a module of the page imported with the server stopped"];
  throw new TypeError(error.message);
});

test("Given the server stopped before a grammar loads, when a file in its language opens, then its lines show plain, with nothing thrown", async () => {
  const { useTokens } = await import("../../../../../src/features/sheet/highlight");
  const tokens = createRoot(() =>
    useTokens(
      () => "a.diff",
      () => ["+a"],
    ),
  );
  flush();
  await settle();
  await settle();
  expect(tokens(0, "+a")).toBeUndefined();
});
