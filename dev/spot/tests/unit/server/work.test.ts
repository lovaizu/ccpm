import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Unreadable } from "../../../../../plugins/spot/server/kept";
import { readWork, writeWork } from "../../../../../plugins/spot/server/work";
import { newFolder } from "../folders";
import { thrown } from "../thrown";

let folder: string;
beforeEach(() => {
  folder = newFolder();
});

const THREAD = {
  id: "t1",
  path: "README.md",
  exchanges: [{ id: "t1", comment: "Why?", state: "done" as const }],
};

test("Given a repository with no .spot/, when readWork reads it, then it gives no thread and no message seen", () => {
  expect(readWork(folder)).toEqual({ threads: [], view: { seen: [] } });
});

test("Given a repository with no .spot/, when writeWork keeps the work, then .spot/ holds a .gitignore of * and state.json with the work", () => {
  const work = { threads: [THREAD], view: { seen: ["t1"], picked: "README.md" } };
  writeWork(folder, work);
  expect([
    readFileSync(join(folder, ".spot", ".gitignore"), "utf8"),
    JSON.parse(readFileSync(join(folder, ".spot", "state.json"), "utf8")),
  ]).toEqual(["*\n", work]);
});

test("Given a .spot/ whose .gitignore the user changed, when writeWork keeps the work, then the .gitignore stays as it was and readWork gives the work back", () => {
  mkdirSync(join(folder, ".spot"));
  writeFileSync(join(folder, ".spot", ".gitignore"), "state.json\n");
  const work = { threads: [], view: { seen: [] } };
  writeWork(folder, work);
  expect([readFileSync(join(folder, ".spot", ".gitignore"), "utf8"), readWork(folder)]).toEqual([
    "state.json\n",
    work,
  ]);
});

const THREADS = 'its "threads" must be the list of threads that spot wrote';

test("Given a state.json whose threads aren't threads, when readWork reads it, then it refuses as Unreadable, naming threads", () => {
  mkdirSync(join(folder, ".spot"));
  const file = join(folder, ".spot", "state.json");
  writeFileSync(file, '{"threads":[{"id":""}],"view":{"seen":[]}}');
  expect(thrown(() => readWork(folder))).toEqual({
    type: Unreadable,
    message: `${file} can't be read: ${THREADS}, not "" at 0.id. Fix the file or remove it, then run /spot:up again`,
  });
});

test("Given a state.json with no threads, when readWork reads it, then it refuses as Unreadable, naming threads", () => {
  mkdirSync(join(folder, ".spot"));
  const file = join(folder, ".spot", "state.json");
  writeFileSync(file, '{"view":{"seen":[]}}');
  expect(thrown(() => readWork(folder))).toEqual({
    type: Unreadable,
    message: `${file} can't be read: ${THREADS}, not left out at threads. Fix the file or remove it, then run /spot:up again`,
  });
});

test("Given a state.json that is a list, when readWork reads it, then it refuses as Unreadable, naming threads", () => {
  mkdirSync(join(folder, ".spot"));
  const file = join(folder, ".spot", "state.json");
  writeFileSync(file, "[]");
  expect(thrown(() => readWork(folder))).toEqual({
    type: Unreadable,
    message: `${file} can't be read: ${THREADS}, not []. Fix the file or remove it, then run /spot:up again`,
  });
});
