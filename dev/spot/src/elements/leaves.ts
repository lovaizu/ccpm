// Which blocks of Markdown, as GitHub reads it, are leaves, those that hold no other block, and the
// lines of the text that each comes from.
import type { Nodes, Root } from "mdast";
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
 * Gives the lines of `text`, Markdown as GitHub reads it, counted from 1, that each of its leaf
 * blocks comes from, from its first line to its last, in their order down the text, or [] where it
 * holds none, as in an empty text.
 */
export function leafLinesOf(text: string): { start: number; end: number }[] {
  return leavesIn(treeOf(text)).flatMap((leaf) =>
    leaf.position === undefined
      ? []
      : [{ start: leaf.position.start.line, end: leaf.position.end.line }],
  );
}
