import { expect, test } from "bun:test";
import { WrongMessage } from "../../../../../plugins/spot/contract/message";
import {
  diffOf,
  fileLinesOf,
  htmlAddressOf,
  htmlPartsOf,
  htmlPathOf,
  keysOf,
  pullRequestFilesOf,
  splitLines,
  treeOf,
} from "../../../../../plugins/spot/contract/reads";
import { thrown } from "../thrown";

test.each([
  ["treeOf", treeOf, { paths: ["README.md", "src/a.ts"] }],
  ["fileLinesOf", fileLinesOf, { lines: ["# Title", ""] }],
  ["keysOf", keysOf, { submit: ["enter"], newline: ["shift+enter", "ctrl+j"] }],
  ["pullRequestFilesOf", pullRequestFilesOf, { base: "a".repeat(40), paths: [] }],
  ["diffOf", diffOf, { diff: "@@ -1 +1 @@", sides: { old: "a\n", new: "b\n" } }],
  ["diffOf", diffOf, { diff: "", sides: null }],
  ["htmlAddressOf", htmlAddressOf, { address: "/html/key/a.html" }],
])("Given a read in its form, when %s reads it, then it gives it", (_name, read, value) => {
  expect<unknown>(read(value)).toEqual(value);
});

test.each([
  [
    "treeOf",
    treeOf,
    { paths: [1] },
    'a tree must be { "paths": [<a path from the repository\'s top>, ...] }, not 1 at paths.0',
  ],
  [
    "fileLinesOf",
    fileLinesOf,
    {},
    'a file must be { "lines": [<a line without its ending>, ...] }, not left out',
  ],
  [
    "keysOf",
    keysOf,
    { submit: [], newline: "enter" },
    'keys must be { "submit": [<keystroke, such as enter>, ...], "newline": [<keystroke>, ...] }, not "enter"',
  ],
  [
    "pullRequestFilesOf",
    pullRequestFilesOf,
    { base: "", paths: [] },
    'a pull request\'s files must be { "base": <a commit\'s full hash>, "paths": [<a path from the repository\'s top>, ...] }, not ""',
  ],
  [
    "diffOf",
    diffOf,
    { diff: "" },
    'a diff must be { "diff": <text>, "sides": { "old": <text>, "new": <text> } or null }, not left out',
  ],
  [
    "htmlAddressOf",
    htmlAddressOf,
    { address: 1 },
    "an HTML file's address must be { \"address\": <the path on spot's server> }, not 1",
  ],
])(
  "Given a read in a wrong form, when %s reads it, then it refuses, naming the form",
  (_name, read, value, message) => {
    expect(thrown(() => read(value))).toEqual({ type: WrongMessage, message });
  },
);

test.each([
  ["", []],
  ["a\n", ["a"]],
  ["a\r\n\nb", ["a", "", "b"]],
  ["a\n\n", ["a", ""]],
  ["a\rb", ["a\rb"]],
])("Given the text %j, when splitLines splits it, then it gives the lines %j", (text, lines) => {
  expect(splitLines(text)).toEqual(lines);
});

test("Given a key and a path with a space and a #, when htmlPathOf makes the address, then it URL-encodes each part of the path", () => {
  expect(htmlPathOf("key", "my docs/a#1.html")).toBe("/html/key/my%20docs/a%231.html");
});

test("Given an HTML file's address, when htmlPartsOf takes it apart, then it gives the key and the decoded path", () => {
  expect(htmlPartsOf("/html/key/my%20docs/a%231.html")).toEqual({
    key: "key",
    path: "my docs/a#1.html",
  });
});

test("Given a path that isn't under the HTML path, when htmlPartsOf takes it apart, then it gives no key", () => {
  expect(htmlPartsOf("/api/tree")).toEqual({ key: "", path: "" });
});

test("Given an address that isn't URL-encoded, when htmlPartsOf takes it apart, then it gives the key and no path", () => {
  expect(htmlPartsOf("/html/key/%zz")).toEqual({ key: "key", path: undefined });
});
