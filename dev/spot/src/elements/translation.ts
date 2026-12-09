// Which leaf blocks of Markdown are prose that the page shows translated, the Markdown of the words
// of each as it goes to be translated, and how a translation reads as the words of its block.
import type { Root } from "mdast";
import { gfmToMarkdown } from "mdast-util-gfm";
import { mathToMarkdown } from "mdast-util-math";
import { toMarkdown } from "mdast-util-to-markdown";
import { toString } from "mdast-util-to-string";
import { type Leaf, treeOf } from "./leaves";

/**
 * Gives the Markdown of the words of `leaf`, a leaf block as rendered.ts marks it, where it's a
 * paragraph or a heading whose words hold any text: its inline code, math, links, and marks
 * written out as Markdown, and none of the marks of the blocks around it, such as a quote's `>`;
 * or undefined for any other block, as code, diagrams, formulas, tables, and raw HTML stay as
 * written.
 */
export function proseOf(leaf: Leaf): string | undefined {
  if (leaf.type !== "paragraph" && leaf.type !== "heading") return undefined;
  if (toString(leaf).trim() === "") return undefined;
  return toMarkdown(
    { type: "paragraph", children: leaf.children },
    { extensions: [gfmToMarkdown(), mathToMarkdown()] },
  ).trim();
}

/**
 * Gives the syntax tree, as treeOf() of leaves.ts gives it, whose one paragraph holds the words of
 * `translation`, the translation of what proseOf() gave: its Markdown read as a paragraph, or its
 * text as it stands where it reads as another block, such as a list, which a block of words never
 * becomes.
 */
export function wordsOf(translation: string): Root {
  const tree = treeOf(translation);
  const [only] = tree.children;
  if (tree.children.length === 1 && only?.type === "paragraph") return tree;
  return {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", value: translation }] }],
  };
}
