import { beforeEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { storageIn, Unreadable } from "../../../../../../plugins/spot/server/infra/storage";
import { newFolder } from "../../folders";
import { PLUGIN } from "../../processes";
import { thrown } from "../../thrown";

let top: string;
let data: string;
beforeEach(() => {
  top = newFolder();
  data = join(newFolder(), "data", "spot");
});

const THREAD = {
  id: "t1",
  path: "README.md",
  exchanges: [{ id: "t1", comment: "Why?", state: "done" as const }],
};

const state = () => join(top, ".spot", "state.json");

function keptState(text: string): void {
  mkdirSync(join(top, ".spot"));
  writeFileSync(state(), text);
}

test("Given a repository with no .spot/, when the work is read, then it gives no thread and no message seen", () => {
  expect(storageIn(top, data).readWork()).toEqual({ threads: [], view: { seen: [] } });
});

test("Given a repository with no .spot/, when the work is kept, then .spot/ holds a .gitignore of * and state.json with the work", () => {
  const work = { threads: [THREAD], view: { seen: ["t1"], picked: "README.md" } };
  storageIn(top, data).keepWork(work);
  expect([
    readFileSync(join(top, ".spot", ".gitignore"), "utf8"),
    JSON.parse(readFileSync(state(), "utf8")),
  ]).toEqual(["*\n", work]);
});

test("Given a .spot/ whose .gitignore the user changed, when the work is kept, then the .gitignore stays as it was and the work reads back", () => {
  mkdirSync(join(top, ".spot"));
  writeFileSync(join(top, ".spot", ".gitignore"), "state.json\n");
  const work = { threads: [], view: { seen: [] } };
  const storage = storageIn(top, data);
  storage.keepWork(work);
  expect([readFileSync(join(top, ".spot", ".gitignore"), "utf8"), storage.readWork()]).toEqual([
    "state.json\n",
    work,
  ]);
});

test("Given a data folder with no preferences.json, when the preferences are read, then it gives none", () => {
  expect(storageIn(top, data).readPreferences()).toEqual({});
});

test("Given a data folder not yet made, when preferences are kept, then preferences.json holds them as indented JSON, read back, and no .new file stays", () => {
  const storage = storageIn(top, data);
  storage.keepPreferences({ language: "en" });
  const file = join(data, "preferences.json");
  expect([
    readFileSync(file, "utf8"),
    storage.readPreferences(),
    existsSync(`${file}.new`),
  ]).toEqual(['{\n  "language": "en"\n}\n', { language: "en" }, false]);
});

// A limit on the size of a file that a process writes stops its write part of the way, as a full disk
// does, so the write runs in a process of its own.
function keptPastTheLimit(work: unknown) {
  const storage = join(PLUGIN, "server", "infra", "storage.ts");
  const script = `import { storageIn } from ${JSON.stringify(storage)};
storageIn(${JSON.stringify(top)}, ${JSON.stringify(data)}).keepWork(${JSON.stringify(work)});`;
  return Bun.spawnSync(["sh", "-c", 'ulimit -f 1; exec bun -e "$0"', script], {
    stderr: "pipe",
  });
}

test("Given work kept, when a write of more work stops in the middle, then the work reads back as it was", () => {
  const before = { threads: [THREAD], view: { seen: [] } };
  const storage = storageIn(top, data);
  storage.keepWork(before);
  const seen = Array.from({ length: 1000 }, (_, at) => `message ${at}`);
  const { success } = keptPastTheLimit({ ...before, view: { seen } });
  expect([success, storage.readWork()]).toEqual([false, before]);
});

const unreadable = (file: string, why: string) => ({
  type: Unreadable,
  message: `${file} can't be read: ${why}. Fix the file or remove it, then run /spot:up again`,
});

test("Given a state.json that isn't JSON, when the work is read, then it refuses, naming the file and the fix", () => {
  keptState("{");
  expect(thrown(() => storageIn(top, data).readWork())).toEqual(
    unreadable(state(), "it must be JSON"),
  );
});

const THREADS = 'its "threads" must be the list of threads that spot wrote';

test.each([
  ["whose threads aren't threads", '{"threads":[{"id":""}],"view":{"seen":[]}}', 'not "" at 0.id'],
  ["with no threads", '{"view":{"seen":[]}}', "not left out at threads"],
  ["that is a list", "[]", "not []"],
])(
  "Given a state.json %s, when the work is read, then it refuses, naming threads",
  (_what, text, not) => {
    keptState(text);
    expect(thrown(() => storageIn(top, data).readWork())).toEqual(
      unreadable(state(), `${THREADS}, ${not}`),
    );
  },
);

test("Given a preferences.json with a wrong scheme, when the preferences are read, then it refuses, naming the file and the fix", () => {
  mkdirSync(data, { recursive: true });
  const file = join(data, "preferences.json");
  writeFileSync(file, '{"scheme":"sepia"}');
  expect(thrown(() => storageIn(top, data).readPreferences())).toEqual(
    unreadable(
      file,
      'the preference "scheme" must be "system", "light", or "dark", or left out, not "sepia"',
    ),
  );
});

test("Given a state.json that is a folder, when the work is read, then the error of the read passes as it is", () => {
  mkdirSync(state(), { recursive: true });
  expect(thrown(() => storageIn(top, data).readWork())).toEqual({
    type: Error,
    message: "EISDIR: illegal operation on a directory, read",
  });
});
