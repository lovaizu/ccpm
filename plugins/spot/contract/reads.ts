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

export function splitLines(text: string): string[] {
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

const KEYS =
  'keys must be { "submit": [<keystroke, such as enter>, ...], "newline": [<keystroke>, ...] }';

const Keys = JsonObject(
  { submit: v.array(v.string(KEYS), KEYS), newline: v.array(v.string(KEYS), KEYS) },
  KEYS,
);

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

export const HTML_PATH = "/html/";

export function htmlPathOf(key: string, path: string): string {
  return `${HTML_PATH}${key}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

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
