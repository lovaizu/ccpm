import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { watchFiles } from "../../../../../plugins/spot/server/changes";
import { newFolder } from "../folders";

let folder: string;
beforeEach(() => {
  folder = newFolder();
  mkdirSync(join(folder, ".git"));
  mkdirSync(join(folder, ".spot"));
  mkdirSync(join(folder, "docs"));
});

// The paths that the watch tells, once each write has paused and settled.
async function toldAfter(write: () => void): Promise<string[]> {
  const told: string[] = [];
  watchFiles(folder, (path) => told.push(path));
  write();
  await Bun.sleep(1000);
  return told;
}

test("Given a file written three times in a moment, when the writes pause, then the page is told of it once", async () => {
  const told = await toldAfter(() => {
    writeFileSync(join(folder, "docs", "a.md"), "1");
    writeFileSync(join(folder, "docs", "a.md"), "12");
    writeFileSync(join(folder, "docs", "a.md"), "123");
  });
  expect(told).toEqual(["docs/a.md"]);
});

test("Given writes under .git/ and .spot/ and to .spotless, when they pause, then the page is told of .spotless alone", async () => {
  const told = await toldAfter(() => {
    writeFileSync(join(folder, ".git", "index"), "1");
    writeFileSync(join(folder, ".spot", "state.json"), "1");
    writeFileSync(join(folder, ".spotless"), "1");
  });
  expect(told).toEqual([".spotless"]);
});
