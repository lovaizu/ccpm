import type { Code, Nodes, Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { mathFromMarkdown } from "mdast-util-math";
import { frontmatter } from "micromark-extension-frontmatter";
import { gfm } from "micromark-extension-gfm";
import { math } from "micromark-extension-math";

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

export type Leaf = Extract<Nodes, { type: (typeof LEAF_KINDS)[number] }>;

const LEAVES: ReadonlySet<string> = new Set(LEAF_KINDS);

function isLeaf(node: Nodes): node is Leaf {
  return LEAVES.has(node.type);
}

const DOLLAR = 36;

const CLOSED_AFTER_SPACE = /^\$[^$]*\s\$$/;

function isDigit(code: number | null): boolean {
  return code !== null && code >= 48 && code <= 57;
}

function mathOfGitHub(): ReturnType<typeof math> {
  const read = math();
  const formulas = [read.text?.[DOLLAR] ?? /* istanbul ignore next -- math() reads formulas */ []];
  return {
    ...read,
    text: {
      [DOLLAR]: formulas.flat().map((formula) => ({
        ...formula,
        tokenize(effects, ok, nok) {
          const before = this.now();
          return formula.tokenize.call(
            this,
            effects,
            (code) => {
              const written = this.sliceSerialize({ start: before, end: this.now() });
              return (isDigit(code) || CLOSED_AFTER_SPACE.test(written) ? nok : ok)(code);
            },
            nok,
          );
        },
      })),
    },
  };
}

export function treeOf(text: string): Root {
  return fromMarkdown(text, {
    extensions: [frontmatter(["yaml"]), gfm(), mathOfGitHub()],
    mdastExtensions: [frontmatterFromMarkdown(["yaml"]), gfmFromMarkdown(), mathFromMarkdown()],
  });
}

export function linesFrom1Of(node: Nodes): { start: number; end: number } {
  return {
    start: node.position?.start.line ?? /* istanbul ignore next -- treeOf() places each node */ 1,
    end: node.position?.end.line ?? /* istanbul ignore next -- treeOf() places each node */ 1,
  };
}

export function leavesIn(node: Nodes): Leaf[] {
  if (isLeaf(node)) return [node];
  return "children" in node ? node.children.flatMap(leavesIn) : [];
}

const FENCE = /^(?:`{3}|~{3})/;

export function codeStartFrom1Of(code: Code, text: string): number {
  const start = code.position?.start;
  if (start === undefined) return 1;
  const first =
    text.split("\n")[start.line - 1] ?? /* istanbul ignore next -- the line lies in the text */ "";
  return FENCE.test(first.slice(start.column - 1)) ? start.line + 1 : start.line;
}

const UNDRAWN_DIAGRAMS: Readonly<Record<string, string>> = {
  geojson: "GeoJSON",
  topojson: "TopoJSON",
  stl: "STL",
};

export function drawingOf(code: Code): "diagram" | "formula" | undefined {
  const language = code.lang?.toLowerCase();
  if (language === "mermaid") return "diagram";
  if (language === "math") return "formula";
  return undefined;
}

export function unrenderedOf(code: Code): string | undefined {
  const language = code.lang?.toLowerCase() ?? "";
  return Object.hasOwn(UNDRAWN_DIAGRAMS, language) ? UNDRAWN_DIAGRAMS[language] : undefined;
}
