import { settle } from "../../browser";
import { expect, spyOn, test } from "bun:test";
import { createRoot, createSignal, flush } from "solid-js";
import { languageIdOf, useRuns } from "../../../../../src/features/sheet/highlight";

async function runsOf(path: string, lines: string[]) {
  const runs = createRoot(() =>
    useRuns(
      () => path,
      () => lines,
    ),
  );
  flush();
  for (let round = 0; round < 40 && runs(0, lines[0] ?? "") === undefined; round++) await settle();
  return lines.map((line, index) => runs(index, line));
}

test("Given a TypeScript file, when its lines' runs come, then each line's runs join to the line, each with its color for light and dark", async () => {
  const [line] = await runsOf("src/a.ts", ["const a = 1;"]);
  expect([
    line?.map((run) => run.text).join(""),
    line?.every((run) =>
      /^light-dark\(#[0-9a-fA-F]{6}, #[0-9a-fA-F]{6}\)$/.test(String(run.style.color)),
    ),
    line?.find((run) => run.text === "const")?.style.color,
  ]).toEqual(["const a = 1;", true, "light-dark(#8839EF, #CBA6F7)"]);
});

test("Given a computer so slow that more than Shiki's half second passes in a line, when its runs come, then each word still has its color", async () => {
  let now = Date.now();
  const clock = spyOn(Date, "now").mockImplementation(() => (now += 501));
  try {
    const [line] = await runsOf("src/slow.ts", ["const a = 1;"]);
    expect(line?.find((run) => run.text === "const")?.style.color).toBe(
      "light-dark(#8839EF, #CBA6F7)",
    );
  } finally {
    clock.mockRestore();
  }
});

test("Given a file named Dockerfile in capitals, when its lines' runs come, then the whole name names its language", async () => {
  const [line] = await runsOf("DOCKERFILE", ["FROM debian"]);
  expect(line?.map((run) => run.text)).toEqual(["FROM", " debian"]);
});

test("Given a file in a language the page doesn't carry, when its runs are asked, then there are none, for good", async () => {
  const runs = createRoot(() =>
    useRuns(
      () => "a.zig",
      () => ["const a = 1;"],
    ),
  );
  flush();
  await settle();
  expect(runs(0, "const a = 1;")).toBeUndefined();
});

test("Given a line longer than 1000 characters, when its runs come, then it's one run in the color of text", async () => {
  const long = "a".repeat(1001);
  const [line] = await runsOf("a.ts", [long]);
  expect(line?.length).toBe(1);
});

test("Given runs read from the lines as they were, when a line has since changed, then that line shows plain until its new runs come", async () => {
  const runs = createRoot(() =>
    useRuns(
      () => "a.ts",
      () => ["let a;"],
    ),
  );
  flush();
  for (let round = 0; round < 40 && runs(0, "let a;") === undefined; round++) await settle();
  expect([runs(0, "let b;"), runs(1, "x")]).toEqual([undefined, undefined]);
});

test("Given lines that change before their runs come, when the runs of the lines before come late, then only the new lines' runs show", async () => {
  const [lines, setLines] = createSignal(["let a;"]);
  const runs = createRoot(() => useRuns(() => "a.ts", lines));
  flush();
  setLines(["let b;"]);
  flush();
  for (let round = 0; round < 40 && runs(0, "let b;") === undefined; round++) await settle();
  expect([
    runs(0, "let a;"),
    runs(0, "let b;")
      ?.map((run) => run.text)
      .join(""),
  ]).toEqual([undefined, "let b;"]);
});

test.each([
  "a.py",
  "a.js",
  "a.ts",
  "A.java",
  "a.cs",
  "a.cpp",
  "a.php",
  "a.sh",
  "a.c",
  "a.go",
  "a.rs",
  "a.rb",
  "a.kt",
  "a.swift",
  "a.jsx",
  "a.tsx",
  "a.html",
  "a.css",
  "a.scss",
  "a.md",
  "a.json",
  "a.jsonc",
  "a.yml",
  "a.toml",
  "a.xml",
  "a.ini",
  "a.sql",
  "Dockerfile",
  "Makefile",
  "a.diff",
])(
  "Given a file %s of a language the page carries, when its runs come, then they join to its line",
  async (path) => {
    const [line] = await runsOf(path, ["x"]);
    expect(line?.map((run) => run.text).join("")).toBe("x");
  },
);

test("Given a file named by an extension the page carries, when its language's id is asked, then it's Shiki's id of it", () => {
  expect(languageIdOf("src/App.TSX")).toBe("tsx");
});

test("Given a file in a language the page doesn't carry, when its language's id is asked, then there's none", () => {
  expect(languageIdOf("a.zig")).toBeUndefined();
});
