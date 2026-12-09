import { expect, test } from "bun:test";
import { RegisteredCustomLanguages, resolveTheme } from "@pierre/diffs";
import { languageOfDiff } from "../../../../../src/features/diff/colors";

test("Given a TypeScript file, when the language of its diff is asked, then it's typescript", () => {
  expect(languageOfDiff("src/a.ts")).toBe("typescript");
});

test("Given a diff's language asked, when @pierre/diffs is read, then it holds each language that the page carries by its id, and no other", () => {
  languageOfDiff("a.md");
  expect([...RegisteredCustomLanguages.keys()]).toEqual([
    "python",
    "javascript",
    "typescript",
    "java",
    "csharp",
    "cpp",
    "php",
    "shellscript",
    "c",
    "go",
    "rust",
    "ruby",
    "kotlin",
    "swift",
    "jsx",
    "tsx",
    "html",
    "css",
    "scss",
    "markdown",
    "json",
    "jsonc",
    "yaml",
    "toml",
    "xml",
    "ini",
    "sql",
    "docker",
    "make",
    "diff",
  ]);
});

test("Given a file in a language the page doesn't carry, when the language of its diff is asked, then it's text, plain", () => {
  expect(languageOfDiff("a.zig")).toBe("text");
});

test("Given a diff's language asked, when @pierre/diffs resolves the theme of each scheme, then it takes Catppuccin's Latte and Mocha of the page", async () => {
  languageOfDiff("a.md");
  const [light, dark] = await Promise.all([
    resolveTheme("catppuccin-latte"),
    resolveTheme("catppuccin-mocha"),
  ]);
  expect([light.name, light.type, dark.name, dark.type]).toEqual([
    "catppuccin-latte",
    "light",
    "catppuccin-mocha",
    "dark",
  ]);
});
