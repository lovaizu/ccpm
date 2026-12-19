import { expect, mock, test } from "bun:test";
import chromium from "../../../recorded/chromium-160.json";

mock.module("yaml", () => {
  const error = chromium.errors["a module of the page imported with the server stopped"];
  throw new TypeError(error.message);
});

test.failing(
  "Given the server stopped before the YAML reader is fetched, when a JSON file is read, then it is no value, so that it shows as code, with nothing thrown",
  async () => {
    const { valueOf } = await import("../../../../../../src/features/kinds/json/parse");
    expect(await valueOf('{"port": 8080}')).toBeUndefined();
  },
);
