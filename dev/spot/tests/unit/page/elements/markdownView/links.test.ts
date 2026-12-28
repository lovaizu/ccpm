import "../../browser";
import { expect, test } from "bun:test";
import {
  namedIn,
  repositoryPathOf,
  targetOf,
} from "../../../../../src/elements/markdownView/links";

test("Given addresses in docs/guide.md, when the files they name are asked, then each is read from the file's folder, or the top for /, query and fragment left out", () => {
  expect([
    repositoryPathOf("images/a.svg", "docs/guide.md"),
    repositoryPathOf("../a.svg", "docs/guide.md"),
    repositoryPathOf("/a.svg?raw=1#x", "docs/guide.md"),
    repositoryPathOf("my%20file.png", "docs/guide.md"),
    repositoryPathOf("100%.png", "docs/guide.md"),
  ]).toEqual(["docs/images/a.svg", "a.svg", "a.svg", "docs/my file.png", "docs/100%.png"]);
});

test("Given an address at the repository's top, when the file it names is asked, then it's read from the top", () => {
  expect(repositoryPathOf("a.svg", "")).toBe("a.svg");
});

test("Given addresses of other sites and no address at all, when the files they name are asked, then there are none", () => {
  expect([
    repositoryPathOf("https://example.com/a.png", "a.md"),
    repositoryPathOf("data:image/png;base64,AA", "a.md"),
    repositoryPathOf("//example.com/a.png", "a.md"),
    repositoryPathOf("http://[", "a.md"),
  ]).toEqual([undefined, undefined, undefined, undefined]);
});

test("Given a link to a heading of the same document, when where it leads is asked, then the heading, decoded", () => {
  expect(targetOf("#get%20started", "a.md")).toEqual({ kind: "heading", fragment: "get started" });
});

test("Given a link to another site, when where it leads is asked, then the site, by the link as written", () => {
  expect(targetOf("https://example.com/x", "a.md")).toEqual({
    kind: "site",
    url: "https://example.com/x",
  });
});

test("Given links to files with a heading and with none, when where they lead is asked, then the file by its path from the top, with its heading where it has one", () => {
  expect([targetOf("other.md#intro", "docs/a.md"), targetOf("../b.md", "docs/a.md")]).toEqual([
    { kind: "file", path: "docs/other.md", fragment: "intro" },
    { kind: "file", path: "b.md", fragment: undefined },
  ]);
});

test("Given no address at all, when where it leads is asked, then nowhere", () => {
  expect(targetOf("http://[", "a.md")).toBeUndefined();
});

test("Given a document with GitHub's ids, when the element of a fragment is asked, then the one behind the prefix, in its case or lower, or else the one of the fragment itself, or none", () => {
  const root = document.createElement("div");
  root.innerHTML =
    '<h2 id="user-content-intro">Intro</h2><h2 id="user-content-get-started">Get started</h2><p id="note">Note</p>';
  expect([
    namedIn(root, "intro")?.textContent,
    namedIn(root, "Get-Started")?.textContent,
    namedIn(root, "note")?.textContent,
    namedIn(root, "none"),
  ]).toEqual(["Intro", "Get started", "Note", null]);
});
