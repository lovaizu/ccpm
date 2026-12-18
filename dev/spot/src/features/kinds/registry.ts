// The kinds of file that the page knows, in the order that it asks them, each before any that takes
// a wider set of files.
import type { Kind } from "../sheet/kind";
import { code } from "./code/kind";
import { html } from "./html/kind";
import { markdown } from "./markdown/kind";
import { text } from "./text/kind";

const KINDS: readonly Kind[] = [markdown, html, code, text];

export function kindOf(path: string): Kind {
  return (
    KINDS.find((kind) => kind.takes(path)) ??
    /* istanbul ignore next -- text takes every file */ text
  );
}
