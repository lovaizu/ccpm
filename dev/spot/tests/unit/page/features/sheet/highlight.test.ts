import { settle } from "../../browser";
import { expect, spyOn, test } from "bun:test";
import { createRoot, createSignal, flush } from "solid-js";
import { languageIdOf, useTokens } from "../../../../../src/features/sheet/highlight";

async function tokensOf(path: string, lines: string[]) {
  const tokens = createRoot(() =>
    useTokens(
      () => path,
      () => lines,
    ),
  );
  flush();
  for (let round = 0; round < 40 && tokens(0, lines[0] ?? "") === undefined; round++)
    await settle();
  return lines.map((line, index) => tokens(index, line));
}

test("Given a TypeScript file, when its lines' tokens come, then each line's tokens join to the line, each with its color for light and dark", async () => {
  const [line] = await tokensOf("src/a.ts", ["const a = 1;"]);
  expect([
    line?.map((token) => token.text).join(""),
    line?.every((run) =>
      /^light-dark\(#[0-9a-fA-F]{6}, #[0-9a-fA-F]{6}\)$/.test(String(run.style.color)),
    ),
    line?.find((token) => token.text === "const")?.style.color,
  ]).toEqual(["const a = 1;", true, "light-dark(#8839EF, #CBA6F7)"]);
});

test("Given a computer so slow that more than Shiki's half second passes in a line, when its tokens come, then each word still has its color", async () => {
  let now = Date.now();
  const clock = spyOn(Date, "now").mockImplementation(() => (now += 501));
  try {
    const [line] = await tokensOf("src/slow.ts", ["const a = 1;"]);
    expect(line?.find((token) => token.text === "const")?.style.color).toBe(
      "light-dark(#8839EF, #CBA6F7)",
    );
  } finally {
    clock.mockRestore();
  }
});

test("Given a file named Dockerfile in capitals, when its lines' tokens come, then the whole name names its language", async () => {
  const [line] = await tokensOf("DOCKERFILE", ["FROM debian"]);
  expect(line?.map((token) => token.text)).toEqual(["FROM", " debian"]);
});

test("Given a file in a language the page doesn't carry, when its tokens are asked, then there are none, for good", async () => {
  const tokens = createRoot(() =>
    useTokens(
      () => "a.zig",
      () => ["const a = 1;"],
    ),
  );
  flush();
  await settle();
  expect(tokens(0, "const a = 1;")).toBeUndefined();
});

test("Given a line longer than 1000 characters, when its tokens come, then it's one token in the color of text", async () => {
  const long = "a".repeat(1001);
  const [line] = await tokensOf("a.ts", [long]);
  expect(line?.length).toBe(1);
});

test("Given tokens read from the lines as they were, when a line has since changed, then that line shows plain until its new tokens come", async () => {
  const tokens = createRoot(() =>
    useTokens(
      () => "a.ts",
      () => ["let a;"],
    ),
  );
  flush();
  for (let round = 0; round < 40 && tokens(0, "let a;") === undefined; round++) await settle();
  expect([tokens(0, "let b;"), tokens(1, "x")]).toEqual([undefined, undefined]);
});

test("Given lines that change before their tokens come, when the tokens of the lines before come late, then only the new lines' tokens show", async () => {
  const [lines, setLines] = createSignal(["let a;"]);
  const tokens = createRoot(() => useTokens(() => "a.ts", lines));
  flush();
  setLines(["let b;"]);
  flush();
  for (let round = 0; round < 40 && tokens(0, "let b;") === undefined; round++) await settle();
  expect([
    tokens(0, "let a;"),
    tokens(0, "let b;")
      ?.map((token) => token.text)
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
  "Given a file %s of a language the page carries, when its tokens come, then they join to its line",
  async (path) => {
    const [line] = await tokensOf(path, ["x"]);
    expect(line?.map((token) => token.text).join("")).toBe("x");
  },
);

test("Given a file named by an extension the page carries, when its language's id is asked, then it's Shiki's id of it", () => {
  expect(languageIdOf("src/App.TSX")).toBe("tsx");
});

test("Given a file in a language the page doesn't carry, when its language's id is asked, then there's none", () => {
  expect(languageIdOf("a.zig")).toBeUndefined();
});
