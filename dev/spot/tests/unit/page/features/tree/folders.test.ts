import { expect, test } from "bun:test";
import { foldersHolding } from "../../../../../src/features/tree/folders";

test("Given files at the top and in nested folders, when the folders that hold them are asked, then every folder on each path, once each", () => {
  expect(
    foldersHolding(["README.md", "dev/spot/README.md", "dev/spot/src/a.ts", "plugins/x"]),
  ).toEqual(new Set(["dev", "dev/spot", "dev/spot/src", "plugins"]));
});

test("Given no file, when the folders that hold them are asked, then there are none", () => {
  expect(foldersHolding([])).toEqual(new Set());
});
