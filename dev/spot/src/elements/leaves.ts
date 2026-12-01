// Which blocks of Markdown, as GitHub reads it, are leaves, those that hold no other block, and the
// line of the text that a code block's code starts on.
import type { Code, Nodes, Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

// The kinds of leaf block, as mdast names them.
const LEAF_KINDS = ["paragraph", "heading", "code", "thematicBreak", "html", "table"] as const;

/**
 * A leaf block, as CommonMark names a block that holds no other block, a table of GitHub's counted
 * among them: a paragraph, a heading, a code block, a thematic break, a block of raw HTML, or a
 * table. A list's items and a quote hold leaves, so each text of the Markdown lies in one leaf.
 */
export type Leaf = Extract<Nodes, { type: (typeof LEAF_KINDS)[number] }>;

const LEAVES: ReadonlySet<string> = new Set(LEAF_KINDS);

/** Gives whether `node` is a leaf block. */
export function isLeaf(node: Nodes): node is Leaf {
  return LEAVES.has(node.type);
}

/** Gives the syntax tree of `text`, Markdown as GitHub reads it, as mdast names its nodes. */
export function treeOf(text: string): Root {
  return fromMarkdown(text, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
}

// The leaves within `node`, in their order down the text.
function leavesIn(node: Nodes): Leaf[] {
  if (isLeaf(node)) return [node];
  return "children" in node ? node.children.flatMap(leavesIn) : [];
}

/**
 * Gives the leaf blocks of `text`, Markdown as GitHub reads it, in their order down the text, each
 * with the `position` of the lines it comes from, or [] where it holds none, as in an empty text.
 */
export function leavesOf(text: string): Leaf[] {
  return leavesIn(treeOf(text)).filter((leaf) => leaf.position !== undefined);
}

// The start of a fence, which a fenced code block opens with, and an indented one doesn't.
const FENCE = /^(?:`{3}|~{3})/;

/**
 * Gives the line of `text`, counted from 1, that the code of `code`, a code block of `text` as
 * treeOf() gives it, starts on: the line after its opening fence, or its own first line where it's
 * indented; each line of its `value` then lies on the next line of `text`.
 */
export function codeStartOf(code: Code, text: string): number {
  const start = code.position?.start;
  if (start === undefined) return 1;
  const first = text.split("\n")[start.line - 1] ?? "";
  return FENCE.test(first.slice(start.column - 1)) ? start.line + 1 : start.line;
}
