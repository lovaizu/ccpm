import { asked, bodyOf, failAsStopped, reply, settle, TOKEN } from "../browser";
import { expect, test } from "bun:test";
import { createEffect, createMemo, createRoot, flush } from "solid-js";
import * as v from "valibot";
import {
  hearChanges,
  imageOf,
  linesOf,
  markChanged,
  pathsOfFiles,
  useRefreshOnChange,
  Unshown,
} from "../../../../src/state/files";
import { setLanguage } from "../../../../src/i18n/language";
import { MissingToken } from "../../../../src/api/token";
import { caught, rejected } from "../../thrown";
import { withResult } from "../results";

test("Given the paths of the repository's files, when the page asks for them, then it gives them", async () => {
  const paths = await withResult(pathsOfFiles, { paths: ["README.md", "calc.py"] });
  expect([paths, asked[0]?.body]).toEqual([
    ["README.md", "calc.py"],
    '{"command":"tree","params":{}}',
  ]);
});

test("Given a result with no paths, when the page asks for the paths, then it fails, saying the paths are left out", async () => {
  expect(await rejected(withResult(pathsOfFiles, { lines: [] }))).toEqual({
    type: Error,
    message: 'spot: the tree result\'s "paths" must be a list of strings, not left out',
  });
});

test("Given the lines of a file, when the page asks for them, then it asks by the file's path and gives them", async () => {
  const lines = await withResult(() => linesOf("README.md"), { lines: ["# Demo", ""] });
  expect([lines, asked[0]?.body]).toEqual([
    ["# Demo", ""],
    '{"command":"file","params":{"path":"README.md"}}',
  ]);
});

test("Given a result whose lines aren't all text, when the page asks for the lines, then it fails, showing the line that isn't text and where", async () => {
  expect(await rejected(withResult(() => linesOf("a"), { lines: ["a", 1] }))).toEqual({
    type: Error,
    message: 'spot: the file result\'s "lines" must be a list of strings, not 1 at 1',
  });
});

test("Given a result of null, when the page asks for the lines, then it fails, saying the lines must be a list and null came", async () => {
  expect(await rejected(withResult(() => linesOf("a"), null))).toEqual({
    type: Error,
    message: 'spot: the file result\'s "lines" must be a list of strings, not null',
  });
});

test("Given an SVG of the repository, when the page asks for its image, then it gives the image of the server's answer", async () => {
  reply("GET /api/images, an SVG");
  const image = await imageOf("docs/a.svg");
  expect([await image.text(), asked]).toEqual([
    bodyOf("GET /api/images, an SVG"),
    [{ method: "GET", path: "/api/images/docs/a.svg", headers: { "x-spot-token": TOKEN } }],
  ]);
});

async function whyNot(answer: () => void) {
  answer();
  const unshown = v.parse(v.instance(Unshown), await caught(imageOf("a.png")));
  const english = unshown.why();
  setLanguage("ja");
  flush();
  const japanese = unshown.why();
  setLanguage("en");
  flush();
  return { type: unshown.constructor, message: unshown.message, english, japanese };
}

test("Given a token the server refuses, when the page asks for an image, then it can't show it, saying the server rejected the token, in the language in use", async () => {
  expect(await whyNot(() => reply("GET /api/images, no token"))).toEqual({
    type: Unshown,
    message: "the server rejected this page's token",
    english: "the server rejected this page's token",
    japanese: "サーバーがこのページのトークンを拒否しました",
  });
});

test("Given an image outside the repository, when the page asks for it, then it can't show it, saying the file is outside", async () => {
  expect(await whyNot(() => reply("GET /api/images, outside"))).toEqual({
    type: Unshown,
    message: "the file is outside the repository",
    english: "the file is outside the repository",
    japanese: "リポジトリの外のファイルです",
  });
});

test("Given no such image, when the page asks for it, then it can't show it, saying there's no such file", async () => {
  expect(await whyNot(() => reply("GET /api/images, missing"))).toEqual({
    type: Unshown,
    message: "no such file in the repository",
    english: "no such file in the repository",
    japanese: "リポジトリにこのファイルがありません",
  });
});

test("Given a file of another kind, when the page asks for its image, then it can't show it, naming the kinds", async () => {
  expect(await whyNot(() => reply("GET /api/images, not an image"))).toEqual({
    type: Unshown,
    message: "not an SVG, PNG, JPEG, GIF, or WebP file",
    english: "not an SVG, PNG, JPEG, GIF, or WebP file",
    japanese: "SVG・PNG・JPEG・GIF・WebP のファイルではありません",
  });
});

test("Given the server fails on the image, when the page asks for it, then it can't show it, naming the status", async () => {
  expect(await whyNot(() => reply("GET /api/images, a path through a file"))).toEqual({
    type: Unshown,
    message: "the server returned 500",
    english: "the server returned 500",
    japanese: "サーバーが 500 を返しました",
  });
});

test("Given the server has stopped, when the page asks for an image, then it can't show it, saying it can't reach the server", async () => {
  expect(await whyNot(failAsStopped)).toEqual({
    type: Unshown,
    message: "can't reach spot's server",
    english: "can't reach spot's server",
    japanese: "spot のサーバーに接続できません",
  });
});

test("Given an address with no token, when the page asks for an image, then it fails as MissingToken", async () => {
  const hash = location.hash;
  location.hash = "";
  const thrown = await rejected(imageOf("a.png"));
  location.hash = hash;
  expect(thrown).toEqual({
    type: MissingToken,
    message:
      "spot: this URL has no token. Run /spot:up in Claude Code, then open the URL it shows.",
  });
});

test("Given a part hearing the changes, when the server tells a change to two files, then it hears each path in turn", () => {
  const heard: string[] = [];
  const stop = hearChanges((path) => heard.push(path));
  markChanged("docs/a.md");
  markChanged("docs/b.md");
  stop();
  expect(heard).toEqual(["docs/a.md", "docs/b.md"]);
});

test("Given a part that stopped hearing the changes, when the server tells a change, then it hears nothing", () => {
  const heard: string[] = [];
  hearChanges((path) => heard.push(path))();
  markChanged("docs/a.md");
  expect(heard).toEqual([]);
});

async function shownFor(path: string) {
  const runs = { count: 0 };
  const dispose = createRoot((dispose) => {
    const read = createMemo(() => {
      runs.count += 1;
      return Promise.resolve(path);
    });
    useRefreshOnChange(read, () => path);
    createEffect(read, () => undefined);
    return dispose;
  });
  flush();
  await settle();
  flush();
  return { runs, dispose };
}

test("Given a part that shows a computation of a file, when the server tells a change to the file, then the computation runs again", async () => {
  const { runs, dispose } = await shownFor("README.md");
  markChanged("README.md");
  await settle();
  dispose();
  expect(runs.count).toBe(2);
});

test("Given a part that shows a computation of a file, when the server tells a change to another file, then the computation doesn't run again", async () => {
  const { runs, dispose } = await shownFor("README.md");
  markChanged("calc.py");
  await settle();
  dispose();
  expect(runs.count).toBe(1);
});

test("Given a part that showed a computation of a file and left the page, when the server tells a change to the file, then the computation doesn't run again", async () => {
  const { runs, dispose } = await shownFor("README.md");
  dispose();
  markChanged("README.md");
  await settle();
  expect(runs.count).toBe(1);
});
