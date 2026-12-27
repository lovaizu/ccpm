// What each read of the repository and its pull request gives.
import * as v from "../packages/valibot.js";
import { JsonObject, parsed } from "./message";

const TREE = 'a tree must be { "paths": [<a path from the repository\'s top>, ...] }';

const Tree = JsonObject({ paths: v.array(v.string(TREE), TREE) }, TREE);

export type Tree = v.InferOutput<typeof Tree>;

export function treeOf(value: unknown): Tree {
  return parsed(Tree, value);
}

const LINES = 'a file must be { "lines": [<a line without its ending>, ...] }';

const FileLines = JsonObject({ lines: v.array(v.string(LINES), LINES) }, LINES);

export type FileLines = v.InferOutput<typeof FileLines>;

export function fileLinesOf(value: unknown): FileLines {
  return parsed(FileLines, value);
}

/** The lines of a file's text, as FileLines holds them. */
export function splitLines(text: string): string[] {
  const lines = text.split(/\r?\n/);
  // The line ending of the last line starts no line of its own.
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

const KEYS =
  'keys must be { "submit": [<keystroke, such as enter>, ...], "newline": [<keystroke>, ...] }';

const Keys = JsonObject(
  { submit: v.array(v.string(KEYS), KEYS), newline: v.array(v.string(KEYS), KEYS) },
  KEYS,
);

/** Each keystroke as `ctrl`, `shift`, `alt`, `cmd`, and the key, those held, joined by `+`. */
export type Keys = v.InferOutput<typeof Keys>;

export function keysOf(value: unknown): Keys {
  return parsed(Keys, value);
}

const PULL_REQUEST =
  'a pull request\'s files must be { "base": <a commit\'s full hash>, "paths": [<a path from the repository\'s top>, ...] }';

const PullRequestFiles = JsonObject(
  {
    base: v.pipe(v.string(PULL_REQUEST), v.nonEmpty(PULL_REQUEST)),
    paths: v.array(v.string(PULL_REQUEST), PULL_REQUEST),
  },
  PULL_REQUEST,
);

/** `base` is the commit where the branch left its base branch, which each diff starts from. */
export type PullRequestFiles = v.InferOutput<typeof PullRequestFiles>;

export function pullRequestFilesOf(value: unknown): PullRequestFiles {
  return parsed(PullRequestFiles, value);
}

const DIFF = 'a diff must be { "diff": <text>, "sides": { "old": <text>, "new": <text> } or null }';

const Diff = JsonObject(
  {
    diff: v.string(DIFF),
    sides: v.nullable(JsonObject({ old: v.string(DIFF), new: v.string(DIFF) }, DIFF)),
  },
  DIFF,
);

/** `sides` let the page show the unchanged lines that the diff leaves out. */
export type Diff = v.InferOutput<typeof Diff>;

export function diffOf(value: unknown): Diff {
  return parsed(Diff, value);
}

const HTML_ADDRESS = "an HTML file's address must be { \"address\": <the path on spot's server> }";

const HtmlAddress = JsonObject({ address: v.string(HTML_ADDRESS) }, HTML_ADDRESS);

export type HtmlAddress = v.InferOutput<typeof HtmlAddress>;

export function htmlAddressOf(value: unknown): HtmlAddress {
  return parsed(HtmlAddress, value);
}

// An HTML file's address is the HTML path, the key of the HTML file's folder, then the path from the
// repository's top, each part URL-encoded, so that what the file loads by a relative address comes
// under the same key.

export const HTML_PATH = "/html/";

/** `path` is from the repository's top. */
export function htmlPathOf(key: string, path: string): string {
  return `${HTML_PATH}${key}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** `key` is empty for a path not under HTML_PATH, and `path` undefined where it isn't URL-encoded. */
export function htmlPartsOf(pathname: string): { key: string; path: string | undefined } {
  const [key = "", ...parts] = pathname.startsWith(HTML_PATH)
    ? pathname.slice(HTML_PATH.length).split("/")
    : [];
  try {
    return { key, path: decodeURIComponent(parts.join("/")) };
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return { key, path: undefined };
  }
}
