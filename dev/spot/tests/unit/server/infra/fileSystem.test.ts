import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileSystemIn } from "../../../../../../plugins/spot/server/infra/fileSystem";
import { newFolder } from "../../folders";
import { thrown } from "../../thrown";

let top: string;
beforeEach(() => {
  top = newFolder();
  mkdirSync(join(top, ".git"));
  mkdirSync(join(top, ".spot"));
  mkdirSync(join(top, "docs"));
});

test("Given a file and a link to it, when their real paths are asked from the top, then both give the file's", () => {
  writeFileSync(join(top, "docs", "a.md"), "");
  symlinkSync(join(top, "docs", "a.md"), join(top, "link.md"));
  const files = fileSystemIn(top);
  expect([files.realPath("docs/a.md"), files.realPath("link.md")]).toEqual([
    join(top, "docs", "a.md"),
    join(top, "docs", "a.md"),
  ]);
});

test("Given nothing at a path, when its real path is asked, then it gives none", () => {
  expect(fileSystemIn(top).realPath("none.md")).toBeUndefined();
});

test("Given a path through a file as if it were a folder, when its real path is asked, then the error passes as it is", () => {
  writeFileSync(join(top, "a.md"), "");
  expect(thrown(() => fileSystemIn(top).realPath("a.md/b"))).toEqual({
    type: Error,
    message: `ENOTDIR: not a directory, lstat '${top}/a.md/b'`,
  });
});

test("Given a file and a folder, when each is asked whether it's a file, then the file alone is", () => {
  writeFileSync(join(top, "a.md"), "");
  const files = fileSystemIn(top);
  expect([files.isFile(join(top, "a.md")), files.isFile(join(top, "docs"))]).toEqual([true, false]);
});

test("Given a file, when the file to send is asked, then it gives it with the type of its name", async () => {
  writeFileSync(join(top, "a.md"), "abc");
  const file = fileSystemIn(top).file(join(top, "a.md"));
  expect([await file.text(), file.type]).toEqual(["abc", "text/markdown"]);
});

test("Given a file, when its size and bytes are asked, then it gives both", async () => {
  writeFileSync(join(top, "a.md"), "abc");
  const files = fileSystemIn(top);
  const real = join(top, "a.md");
  expect([files.sizeBytes(real), await files.bytes(real)]).toEqual([
    3,
    new TextEncoder().encode("abc"),
  ]);
});

test("Given a home with a keybindings.json, when it's asked, then it gives its path and text", () => {
  const home = newFolder();
  mkdirSync(join(home, ".claude"));
  writeFileSync(join(home, ".claude", "keybindings.json"), "{}");
  const files = fileSystemIn(top, home);
  expect([files.keybindingsPath, files.keybindings()]).toEqual([
    join(home, ".claude", "keybindings.json"),
    "{}",
  ]);
});

test("Given a home with no keybindings.json, when it's asked, then it gives none", () => {
  expect(fileSystemIn(top, newFolder()).keybindings()).toBeUndefined();
});

test("Given a keybindings.json that is a folder, when it's asked, then the error of the read passes", () => {
  const home = newFolder();
  mkdirSync(join(home, ".claude", "keybindings.json"), { recursive: true });
  expect(() => fileSystemIn(top, home).keybindings()).toThrow("EISDIR");
});

// The watch hears of a write when the system tells of it, which no fake clock hastens, so the case
// waits for the first path told, then long enough past the pause to see any second one.
async function toldAfter(write: () => void): Promise<string[]> {
  const told: string[] = [];
  fileSystemIn(top).watch((path) => told.push(path));
  write();
  while (told.length === 0) await Bun.sleep(10);
  await Bun.sleep(200);
  return told;
}

test("Given a file written three times in a moment, when the writes pause, then it's told once", async () => {
  const told = await toldAfter(() => {
    writeFileSync(join(top, "docs", "a.md"), "1");
    writeFileSync(join(top, "docs", "a.md"), "12");
    writeFileSync(join(top, "docs", "a.md"), "123");
  });
  expect(told).toEqual(["docs/a.md"]);
});

test("Given writes under .git/ and .spot/ and to .spotless, when they pause, then .spotless alone is told", async () => {
  const told = await toldAfter(() => {
    writeFileSync(join(top, ".git", "index"), "1");
    writeFileSync(join(top, ".spot", "state.json"), "1");
    writeFileSync(join(top, ".spotless"), "1");
  });
  expect(told).toEqual([".spotless"]);
});
