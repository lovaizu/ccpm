// Which leaf blocks of Markdown are prose that the page shows translated, the Markdown of the words
// of each as it goes to be translated, and how a translation reads as the words of its block, its
// reference links and footnote marks as the file defines and numbers them.
import type { ElementContent } from "hast";
import type { Definition, FootnoteDefinition, Nodes, Root } from "mdast";
import { gfmToMarkdown } from "mdast-util-gfm";
import { mathToMarkdown } from "mdast-util-math";
import { toMarkdown } from "mdast-util-to-markdown";
import { toString } from "mdast-util-to-string";
import { type Leaf, treeOf } from "./leaves";

// The Markdown of `node`, its marks of GitHub and its math as treeOf() of leaves.ts reads them.
function markdownOf(node: Nodes): string {
  return toMarkdown(node, { extensions: [gfmToMarkdown(), mathToMarkdown()] }).trim();
}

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
  return markdownOf({ type: "paragraph", children: leaf.children });
}

// The definitions of links and footnotes within `node`, in their order down the text.
function definitionsIn(node: Nodes): Array<Definition | FootnoteDefinition> {
  if (node.type === "definition" || node.type === "footnoteDefinition") return [node];
  return "children" in node ? node.children.flatMap(definitionsIn) : [];
}

/**
 * Gives the Markdown of the definitions of links and footnotes in `tree`, a tree that treeOf() of
 * leaves.ts gives, in their order down the text, each with what it holds, or "" where it holds
 * none, for wordsOf() to read a translation's reference links and footnote marks by.
 */
export function definitionsOf(tree: Root): string {
  const definitions = definitionsIn(tree);
  if (definitions.length === 0) return "";
  return markdownOf({ type: "root", children: definitions });
}

/**
 * Gives the syntax tree, as treeOf() of leaves.ts gives it, whose first child is the paragraph of
 * the words of `translation`, the translation of what proseOf() gave, read with `definitions`, the
 * file's definitions as definitionsOf() gives them, so that a reference link or a footnote mark
 * that the file defines reads as one; the definitions follow it. Where the translation reads as
 * another block, such as a list, which a block of words never becomes, the paragraph holds its
 * text as it stands, alone.
 */
export function wordsOf(translation: string, definitions: string): Root {
  const tree = treeOf(definitions === "" ? translation : `${translation}\n\n${definitions}`);
  const words = tree.children.filter(
    (child) =>
      (child.position?.start.offset ?? /* istanbul ignore next -- treeOf() places each node */ 0) <
      translation.length,
  );
  const [only] = words;
  if (words.length === 1 && only?.type === "paragraph") return tree;
  return {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", value: translation }] }],
  };
}

// The footnote that `node` marks, by the address of its link, where it's a footnote mark as
// rendered.ts renders one.
function footnoteOf(node: ElementContent): string | undefined {
  if (node.type !== "element" || node.tagName !== "sup") return undefined;
  const [link] = node.children;
  if (link?.type !== "element" || link.properties.dataFootnoteRef === undefined) return undefined;
  return String(link.properties.href);
}

// The footnote marks within `nodes`, in their order.
function marksIn(nodes: ElementContent[]): ElementContent[] {
  return nodes.flatMap((node) => {
    if (footnoteOf(node) !== undefined) return [node];
    return node.type === "element" ? marksIn(node.children) : [];
  });
}

/**
 * Gives `words`, the elements of a translation's words as rendered.ts renders them, with each
 * footnote mark in place of the mark of `written`, the elements of the block's words as written,
 * that marks the same footnote, the first such mark that no mark before took, so that it shows the
 * number that the file gives the footnote and the footnote leads back to it. A mark that `written`
 * has no mark left for stays as the translation's.
 */
export function footnotesKept(
  words: ElementContent[],
  written: ElementContent[],
): ElementContent[] {
  const left = marksIn(written);
  const kept = (node: ElementContent): ElementContent => {
    const footnote = footnoteOf(node);
    if (footnote === undefined) {
      return node.type === "element" ? { ...node, children: node.children.map(kept) } : node;
    }
    const mark = left.find((each) => footnoteOf(each) === footnote);
    if (mark === undefined) return node;
    left.splice(left.indexOf(mark), 1);
    return mark;
  };
  return words.map(kept);
}
