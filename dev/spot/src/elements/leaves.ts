// Which blocks of Markdown, as GitHub reads it, are leaves, those that hold no other block, the
// lines of the text that a node comes from, and the line that a code block's code starts on.
import type { Code, Nodes, Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { mathFromMarkdown } from "mdast-util-math";
import { frontmatter } from "micromark-extension-frontmatter";
import { gfm } from "micromark-extension-gfm";
import { math } from "micromark-extension-math";

// The kinds of leaf block, as mdast names them.
const LEAF_KINDS = [
  "yaml",
  "paragraph",
  "heading",
  "code",
  "math",
  "thematicBreak",
  "html",
  "table",
] as const;

/**
 * A leaf block, as CommonMark names a block that holds no other block, the front matter, a table and
 * a block of math of GitHub's counted among them: the front matter, a paragraph, a heading, a code
 * block, a block of math, a thematic break, a block of raw HTML, or a table. A list's items and a quote hold leaves, so each text of
 * the Markdown lies in one leaf.
 */
export type Leaf = Extract<Nodes, { type: (typeof LEAF_KINDS)[number] }>;

const LEAVES: ReadonlySet<string> = new Set(LEAF_KINDS);

// Whether `node` is a leaf block.
function isLeaf(node: Nodes): node is Leaf {
  return LEAVES.has(node.type);
}

/**
 * Gives the syntax tree of `text`, Markdown as GitHub reads it, its YAML front matter and its math
 * among it, as mdast names its nodes.
 */
export function treeOf(text: string): Root {
  return fromMarkdown(text, {
    extensions: [frontmatter(["yaml"]), gfm(), math()],
    mdastExtensions: [frontmatterFromMarkdown(["yaml"]), gfmFromMarkdown(), mathFromMarkdown()],
  });
}

/**
 * Gives the lines of the text that `node`, a node of a tree that treeOf() gives, comes from, its
 * first and its last, each counted from 1.
 */
export function linesOf(node: Nodes): { start: number; end: number } {
  return {
    start: node.position?.start.line ?? /* istanbul ignore next -- treeOf() places each node */ 1,
    end: node.position?.end.line ?? /* istanbul ignore next -- treeOf() places each node */ 1,
  };
}

/**
 * Gives the leaf blocks within `node`, in their order down the text, or [] where it holds none, as
 * an empty text's tree.
 */
export function leavesIn(node: Nodes): Leaf[] {
  if (isLeaf(node)) return [node];
  return "children" in node ? node.children.flatMap(leavesIn) : [];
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
  const first =
    text.split("\n")[start.line - 1] ?? /* istanbul ignore next -- the line lies in the text */ "";
  return FENCE.test(first.slice(start.column - 1)) ? start.line + 1 : start.line;
}

// The languages of a code block that GitHub draws as a picture but the page doesn't, by the name of
// what it draws.
const UNRENDERED: Readonly<Record<string, string>> = {
  geojson: "GeoJSON",
  topojson: "TopoJSON",
  stl: "STL",
};

/**
 * Gives how the page draws `code`, a code block, in place of its code: `diagram` for a Mermaid
 * diagram, `formula` for a block of math, as GitHub draws each, or undefined for code.
 */
export function drawingOf(code: Code): "diagram" | "formula" | undefined {
  const language = code.lang?.toLowerCase();
  if (language === "mermaid") return "diagram";
  if (language === "math") return "formula";
  return undefined;
}

/**
 * Gives the name of what GitHub draws `code`, a code block, as, where the page shows its code in
 * place of the picture, such as GeoJSON for a map, or undefined for any other block.
 */
export function unrenderedOf(code: Code): string | undefined {
  const language = code.lang?.toLowerCase() ?? "";
  return Object.hasOwn(UNRENDERED, language) ? UNRENDERED[language] : undefined;
}
