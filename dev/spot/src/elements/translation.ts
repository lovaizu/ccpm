// Which blocks of Markdown are prose that the page shows translated, and how a translation
// reads as the words of its block.
import type { ElementContent } from "hast";
import type { Definition, FootnoteDefinition, Nodes, Root, TableCell } from "mdast";
import { gfmToMarkdown } from "mdast-util-gfm";
import { mathToMarkdown } from "mdast-util-math";
import { toMarkdown } from "mdast-util-to-markdown";
import { toString } from "mdast-util-to-string";
import { withoutShortcodes } from "./emoji";
import { type Leaf, leavesIn, treeOf } from "./leaves";

// The extensions match those that treeOf() of leaves.ts reads Markdown with.
function markdownOf(node: Nodes): string {
  return toMarkdown(node, { extensions: [gfmToMarkdown(), mathToMarkdown()] }).trim();
}

export type Block = Leaf | TableCell;

/** A table goes cell by cell, so that no translation can change its shape. */
export function blocksIn(tree: Root): Block[] {
  return leavesIn(tree).flatMap((leaf): Block[] =>
    leaf.type === "table" ? leaf.children.flatMap((row) => row.children) : [leaf],
  );
}

const LETTER = /\p{L}/u;

function saysWords(node: Nodes): boolean {
  if (node.type === "text") return LETTER.test(withoutShortcodes(node.value));
  if (node.type === "image" || node.type === "imageReference") {
    return LETTER.test(toString(node));
  }
  // A link that shows its own target, such as a bare URL or a file's name.
  if (node.type === "link" && node.url === toString(node)) return false;
  return "children" in node && node.children.some(saysWords);
}

/**
 * Code, diagrams, formulas, and raw HTML stay as written. Many cells of a table hold a number, a
 * mark, or code alone, which would each cost a request that translates nothing.
 */
export function proseOf(block: Block): string | undefined {
  if (block.type === "tableCell") {
    if (!saysWords(block)) return undefined;
  } else if (block.type !== "paragraph" && block.type !== "heading") {
    return undefined;
  } else if (toString(block).trim() === "") {
    return undefined;
  }
  return markdownOf({ type: "paragraph", children: block.children });
}

/** `words` are the block's text without its marks, which tell the language it's written in. */
export type ProseBlock = {
  text: string;
  words: string;
  lineFrom1: number;
  headingLevel?: number;
};

// TODO(rn@ccpm): 003 fills this from blocksIn() and proseOf(), with each alert's first line taken
// out as rendered.ts's takeAlertsIn() does, so that Markdown.tsx finds each block that it shows by
// the same `text`. Markdown.tsx then takes `translated`, a block's translation by its text, in place
// of `translating`.
/** In their order down the page. */
export function proseBlocksOf(_markdown: string): ProseBlock[] {
  throw new Error("proseBlocksOf() isn't built yet");
}

function definitionsIn(node: Nodes): Array<Definition | FootnoteDefinition> {
  if (node.type === "definition" || node.type === "footnoteDefinition") return [node];
  return "children" in node ? node.children.flatMap(definitionsIn) : [];
}

/** For wordsOf() to read a translation's reference links and footnote marks by. */
export function definitionsOf(tree: Root): string {
  const definitions = definitionsIn(tree);
  if (definitions.length === 0) return "";
  return markdownOf({ type: "root", children: definitions });
}

/**
 * Read with the file's definitions, so that a reference link or a footnote mark that the file
 * defines reads as one. A translation that reads as another block, such as a list, which a block of
 * words never becomes, stays as its text alone.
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

/**
 * Read as a table's cell, as a cell may hold what starts another block elsewhere, such as the
 * `<ul>` of a list in raw HTML.
 */
export function cellWordsOf(translation: string, definitions: string): Root {
  const cell = translation.replaceAll(/\s*\n\s*/g, " ").replaceAll(/\\?\|/g, "\\|");
  return treeOf(`| ${cell} |\n| - |\n\n${definitions}`);
}

// rendered.ts renders a footnote mark as a sup that holds its link.
function footnoteOf(node: ElementContent): string | undefined {
  if (node.type !== "element" || node.tagName !== "sup") return undefined;
  const [link] = node.children;
  if (link?.type !== "element" || link.properties.dataFootnoteRef === undefined) return undefined;
  return String(link.properties.href);
}

function marksIn(nodes: ElementContent[]): ElementContent[] {
  return nodes.flatMap((node) => {
    if (footnoteOf(node) !== undefined) return [node];
    return node.type === "element" ? marksIn(node.children) : [];
  });
}

/**
 * Each footnote mark of the translation takes the place of the written one that marks the same
 * footnote, so that it shows the number that the file gives the footnote and the footnote leads
 * back to it.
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
