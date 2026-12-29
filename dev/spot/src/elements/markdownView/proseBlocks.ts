import type { ElementContent } from "hast";
import type {
  Definition,
  FootnoteDefinition,
  Nodes,
  PhrasingContent,
  Root,
  TableCell,
} from "mdast";
import { gfmToMarkdown } from "mdast-util-gfm";
import { mathToMarkdown } from "mdast-util-math";
import { toMarkdown } from "mdast-util-to-markdown";
import { toString } from "mdast-util-to-string";

export const HARD_LINE_BREAK = "<br>";
import { withoutShortcodes } from "./emoji";
import { type Leaf, leavesIn, linesFrom1Of, treeOf } from "./leaves";
import { takeAlertsIn } from "./rendered";

function markdownOf(node: Nodes): string {
  return toMarkdown(node, { extensions: [gfmToMarkdown(), mathToMarkdown()] }).trim();
}

export type Block = Leaf | TableCell;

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
  if (node.type === "link" && node.url === toString(node)) return false;
  return "children" in node && node.children.some(saysWords);
}

const BREAK_TAG = /^<br\s*\/?>$/i;

function isHardBreak(node: PhrasingContent): boolean {
  return node.type === "break" || (node.type === "html" && BREAK_TAG.test(node.value));
}

function withoutEndSpaces(line: readonly PhrasingContent[]): PhrasingContent[] {
  return line
    .map((node, at) => {
      if (node.type !== "text") return node;
      const value = at === 0 ? node.value.trimStart() : node.value;
      return { ...node, value: at === line.length - 1 ? value.trimEnd() : value };
    })
    .filter((node) => node.type !== "text" || node.value !== "");
}

function hardPartsOf(node: PhrasingContent): PhrasingContent[][] {
  if (isHardBreak(node)) return [[], []];
  if (!("children" in node) || node.children.length === 0) return [[node]];
  return hardLinesIn(node.children).map((children) =>
    children.length === 0 ? [] : [{ ...node, children }],
  );
}

function hardLinesIn(nodes: readonly PhrasingContent[]): PhrasingContent[][] {
  let line: PhrasingContent[] = [];
  const lines = [line];
  for (const parts of nodes.map(hardPartsOf)) {
    for (const [at, part] of parts.entries()) {
      if (at > 0) {
        line = [];
        lines.push(line);
      }
      line.push(...part);
    }
  }
  return lines.length === 1 ? lines : lines.map(withoutEndSpaces);
}

function proseLinesOf(block: Block): string[] | undefined {
  if (block.type === "tableCell") {
    if (!saysWords(block)) return undefined;
  } else if (block.type !== "paragraph" && block.type !== "heading") {
    return undefined;
  } else if (toString(block).trim() === "") {
    return undefined;
  }
  const lines = hardLinesIn(block.children).map((children) =>
    markdownOf({ type: "paragraph", children }),
  );
  return lines.every((line) => line === "") ? undefined : lines;
}

export type ProseBlock = {
  text: string;
  lines?: readonly string[];
  words: string;
  lineFrom1: number;
  headingLevel?: number;
};

function proseLinesIn(tree: Root): [Block, string[]][] {
  return blocksIn(tree).flatMap((block): [Block, string[]][] => {
    const lines = proseLinesOf(block);
    return lines === undefined ? [] : [[block, lines]];
  });
}

export function proseIn(tree: Root): Map<Block, string> {
  return new Map(proseLinesIn(tree).map(([block, lines]) => [block, lines.join(HARD_LINE_BREAK)]));
}

export function proseBlocksOf(markdown: string): ProseBlock[] {
  const tree = treeOf(markdown);
  takeAlertsIn(tree);
  return proseLinesIn(tree).map(([block, lines]) => ({
    text: lines.join(HARD_LINE_BREAK),
    ...(lines.length > 1 && { lines }),
    words: toString(block),
    lineFrom1: linesFrom1Of(block).start,
    ...(block.type === "heading" && { headingLevel: block.depth }),
  }));
}

function definitionsIn(node: Nodes): Array<Definition | FootnoteDefinition> {
  if (node.type === "definition" || node.type === "footnoteDefinition") return [node];
  return "children" in node ? node.children.flatMap(definitionsIn) : [];
}

export function definitionsOf(tree: Root): string {
  const definitions = definitionsIn(tree);
  if (definitions.length === 0) return "";
  return markdownOf({ type: "root", children: definitions });
}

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

export function cellWordsOf(translation: string, definitions: string): Root {
  const cell = translation.replaceAll(/\s*\n\s*/g, " ").replaceAll(/\\?\|/g, "\\|");
  return treeOf(`| ${cell} |\n| - |\n\n${definitions}`);
}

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
