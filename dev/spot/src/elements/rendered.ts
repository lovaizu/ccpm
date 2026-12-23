// How Markdown, as GitHub reads it, turns into the elements that the page shows, as GitHub turns it
// into HTML, sanitized by GitHub's schema, so that no script, no handler of an event, no frame and no
// style of the text reaches the page; each element that the page shows its own way carries a mark of
// what it is.
import GithubSlugger from "github-slugger";
import type { Element, ElementContent, Nodes as HastNodes, Root as HastRoot } from "hast";
import { raw } from "hast-util-raw";
import { defaultSchema, sanitize, type Schema } from "hast-util-sanitize";
import type {
  Blockquote,
  Code,
  Heading,
  Html,
  ListItem,
  Nodes,
  Paragraph,
  Parent,
  Parents,
  PhrasingContent,
  Root,
  Table,
  TableCell,
  TableRow,
  ThematicBreak,
  Yaml,
} from "mdast";
import type { InlineMath, Math } from "mdast-util-math";
import { defaultHandlers, type State, toHast } from "mdast-util-to-hast";
import { toString } from "mdast-util-to-string";
import { VFile } from "vfile";
import { frontMatterTableOf } from "./frontmatter";
import { type Leaf, leavesIn } from "./leaves";

const ALERT_KINDS = ["note", "tip", "important", "warning", "caution"] as const;

export type AlertKind = (typeof ALERT_KINDS)[number];

/**
 * Words that a pull request added to a block or removed from it, shown where they stand. `apart`
 * marks added words that stand apart from the removed words right before them, as two words of a
 * language that puts a space between its words would read as one.
 */
export interface Change extends Parent {
  type: "change";
  change: "added" | "removed";
  apart?: boolean;
  children: PhrasingContent[];
}

declare module "mdast" {
  interface PhrasingContentMap {
    change: Change;
  }

  interface RootContentMap {
    change: Change;
  }
}

/**
 * `tight` marks a paragraph of an item of a tight list, which GitHub shows with no room around it,
 * and `inside` an element of a leaf's raw HTML that stays with its parent, such as `<summary>`, so
 * that what the page puts around a leaf goes inside it.
 */
export type Mark =
  | { kind: "leaf"; leaf: Leaf; tight: boolean; inside: boolean }
  | { kind: "item"; startFrom1: { line: number; column: number } }
  | {
      kind: "cell";
      cell: TableCell;
      lineFrom1: number;
      columnFrom1: number;
      header: string;
      text: string;
    }
  | { kind: "formula"; tex: string }
  | { kind: "alert"; alert: AlertKind }
  | { kind: "change"; change: Change["change"]; apart: boolean };

/**
 * `shown` holds only the leaves that show, as a block may show nothing, as a comment of raw HTML
 * does.
 */
export type Rendered = { tree: HastRoot; marks: Map<string, Mark>; shown: Leaf[] };

/** `readYaml` is given once the YAML reader has come, so that front matter shows as a table. */
export type Labels = {
  footnotes: string;
  backToReference: (reference: number, again: number | undefined) => string;
  readYaml?: ((source: string) => unknown) | undefined;
};

// The raw HTML elements that stay with the element that holds them, so that what the page puts
// around a leaf goes inside one in place of around it.
const STAYING = new Set([
  "summary",
  "li",
  "dt",
  "dd",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "td",
  "th",
  "source",
  "rp",
  "rt",
]);

// The first line of a quote that makes it an alert, as GitHub reads it, the kind in any case.
const ALERT = new RegExp(`^\\[!(${ALERT_KINDS.join("|")})\\][ \\t]*(?:\\r?\\n|$)`, "i");

// GitHub's schema, with the one attribute that carries a mark, which only a mark made here holds,
// as the marks of each text start with a nonce of its own, which no text can know.
const SCHEMA: Schema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    "*": [
      ...(defaultSchema.attributes?.["*"] ??
        /* istanbul ignore next -- GitHub's schema holds attributes for every element */ []),
      "dataSpot",
    ],
  },
};

function nonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Whether the items of `list`, or `item` alone where it lies in no list, are loose, as
// mdast-util-to-hast reads it, which GitHub shows with room between them.
function isLoose(list: Parents | undefined, item: ListItem): boolean {
  const looseItem = (each: ListItem) => each.spread ?? each.children.length > 1;
  if (list?.type !== "list") return looseItem(item);
  return list.spread === true || list.children.some(looseItem);
}

const ALERTS = new WeakMap<Blockquote, AlertKind>();

function takeAlert(node: Blockquote): void {
  if (ALERTS.has(node)) return;
  const [first, ...others] = node.children;
  if (first?.type !== "paragraph") return;
  const [lead, ...after] = first.children;
  if (lead?.type !== "text") return;
  const found = ALERT.exec(lead.value);
  if (found === null) return;
  const value = lead.value.slice(found[0].length);
  if (value === "") first.children = after;
  else lead.value = value;
  if (first.children.length === 0) node.children = others;
  const kind = found[1]?.toLowerCase();
  ALERTS.set(
    node,
    ALERT_KINDS.find((each) => each === kind) ??
      /* istanbul ignore next -- ALERT captures one of ALERT_KINDS */ "note",
  );
}

/** So that each leaf of the tree is the leaf that renderedOf() shows. */
export function takeAlertsIn(tree: Nodes): void {
  if (tree.type === "blockquote") takeAlert(tree);
  if ("children" in tree) tree.children.forEach(takeAlertsIn);
}

// A heading's id leaves out the words removed from it, as a link to the heading names it as it reads
// now.
function keptTextOf(node: Nodes): string {
  if (node.type === "change" && node.change === "removed") return "";
  return "children" in node ? node.children.map(keptTextOf).join("") : toString(node);
}

// Empty, as the page shows what the node stands for its own way.
function emptyFor(state: State, node: Nodes, tagName: string): Element {
  const element: Element = { type: "element", tagName, properties: {}, children: [] };
  state.patch(node, element);
  return element;
}

function handlersOf(
  mark: (element: Element, what: Mark) => Element,
  markOf: (element: ElementContent | undefined) => Mark | undefined,
  slugger: GithubSlugger,
  readYaml: Labels["readYaml"],
) {
  const leaf = (element: Element, node: Leaf) =>
    mark(element, { kind: "leaf", leaf: node, tight: false, inside: false });
  return {
    paragraph: (state: State, node: Paragraph) =>
      leaf(defaultHandlers.paragraph(state, node), node),
    heading: (state: State, node: Heading) => {
      const element = defaultHandlers.heading(state, node);
      element.properties.id = slugger.slug(keptTextOf(node));
      return leaf(element, node);
    },
    thematicBreak: (state: State, node: ThematicBreak) =>
      leaf(defaultHandlers.thematicBreak(state, node), node),
    table: (state: State, node: Table) => leaf(defaultHandlers.table(state, node), node),
    tableRow: (state: State, node: TableRow, parent: Parents | undefined) => {
      const element = defaultHandlers.tableRow(state, node, parent);
      const cells = element.children.filter((child) => child.type === "element");
      const header = parent?.type === "table" ? parent.children[0] : undefined;
      node.children.forEach((cell, index) => {
        const target = cells[index];
        if (target === undefined) return;
        mark(target, {
          kind: "cell",
          cell,
          lineFrom1: node.position?.start.line ?? 1,
          columnFrom1: index + 1,
          header: toString(header?.children[index]),
          text: toString(cell),
        });
      });
      return element;
    },
    // Front matter shows as GitHub's table, or as its source until the YAML reader comes, or where
    // it can't read it.
    yaml: (state: State, node: Yaml) => {
      const table = readYaml === undefined ? undefined : frontMatterTableOf(node.value, readYaml);
      if (table !== undefined) state.patch(node, table);
      return leaf(table ?? emptyFor(state, node, "pre"), node);
    },
    code: (state: State, node: Code) => leaf(emptyFor(state, node, "pre"), node),
    math: (state: State, node: Math) => leaf(emptyFor(state, node, "div"), node),
    inlineMath: (state: State, node: InlineMath) =>
      mark(emptyFor(state, node, "span"), { kind: "formula", tex: node.value }),
    // As mdast-util-to-hast's own, a task's box in its first paragraph, but each paragraph of a
    // tight item kept as one, so that it stays a leaf of its own, marked as tight.
    listItem: (state: State, node: ListItem, parent: Parents | undefined) => {
      const results = state.all(node);
      const properties: Element["properties"] = {};
      if (typeof node.checked === "boolean") {
        let head = results[0];
        if (head?.type !== "element" || head.tagName !== "p") {
          head = { type: "element", tagName: "p", properties: {}, children: [] };
          results.unshift(head);
        }
        const box: Element = {
          type: "element",
          tagName: "input",
          properties: { type: "checkbox", checked: node.checked, disabled: true },
          children: [],
        };
        head.children.unshift(box, { type: "text", value: " " });
        properties.className = ["task-list-item"];
      }
      if (!isLoose(parent, node)) {
        for (const result of results) {
          const what = markOf(result);
          if (what?.kind === "leaf") what.tight = true;
        }
      }
      const element: Element = {
        type: "element",
        tagName: "li",
        properties,
        children: state.wrap(results, true),
      };
      state.patch(node, element);
      const startFrom1 = {
        line:
          node.position?.start.line ?? /* istanbul ignore next -- treeOf() places each node */ 1,
        column:
          node.position?.start.column ?? /* istanbul ignore next -- treeOf() places each node */ 1,
      };
      return state.applyData(node, mark(element, { kind: "item", startFrom1 }));
    },
    change: (state: State, node: Change) => {
      const element: Element = {
        type: "element",
        tagName: node.change === "added" ? "ins" : "del",
        properties: {},
        children: state.all(node),
      };
      state.patch(node, element);
      return mark(element, { kind: "change", change: node.change, apart: node.apart === true });
    },
    blockquote: (state: State, node: Blockquote) => {
      const element = defaultHandlers.blockquote(state, node);
      const alert = ALERTS.get(node);
      if (alert === undefined) return element;
      element.tagName = "div";
      return mark(element, { kind: "alert", alert });
    },
  };
}

// So that a block of raw HTML shows as a leaf too, as many of them as its outermost elements, where
// it opens or closes an element that holds other blocks, such as `<details>`.
function markRaw(tree: HastRoot, blocks: Html[], mark: (element: Element, what: Mark) => void) {
  const holding = (element: Element) => {
    const start = element.position?.start.offset;
    const end = element.position?.end.offset;
    if (start === undefined || end === undefined) return undefined;
    return blocks.find(
      (block) =>
        (block.position?.start.offset ??
          /* istanbul ignore next -- raw() places an element only in a placed block */ Infinity) <=
          start &&
        end <=
          (block.position?.end.offset ??
            /* istanbul ignore next -- raw() places an element only in a placed block */ -Infinity),
    );
  };
  const visit = (node: HastRoot | Element) => {
    for (const child of node.children) {
      if (child.type !== "element") continue;
      const block = child.properties.dataSpot === undefined ? holding(child) : undefined;
      if (block === undefined) visit(child);
      else
        mark(child, {
          kind: "leaf",
          leaf: block,
          tight: false,
          inside: STAYING.has(child.tagName),
        });
    }
  };
  visit(tree);
}

// The sanitizing may take a marked element away.
function keptIn(tree: HastRoot, marks: Map<string, Mark>): Omit<Rendered, "tree"> {
  const kept = new Map<string, Mark>();
  const shown = new Set<Leaf>();
  const visit = (node: HastNodes) => {
    if (node.type === "element") {
      const key = node.properties.dataSpot;
      const what = typeof key === "string" ? marks.get(key) : undefined;
      if (what !== undefined && typeof key === "string") {
        kept.set(key, what);
        if (what.kind === "leaf") shown.add(what.leaf);
      }
    }
    if ("children" in node) node.children.forEach(visit);
  };
  visit(tree);
  const offset = (leaf: Leaf) => leaf.position?.start.offset ?? 0;
  return { marks: kept, shown: [...shown].toSorted((one, other) => offset(one) - offset(other)) };
}

// hast-util-raw and hast-util-sanitize give a root for a root, though their types give any node.
function rootOf(node: HastNodes): HastRoot {
  /* istanbul ignore if -- each gives the kind of node that it took */
  if (node.type !== "root") throw new Error(`a root was given, not a ${node.type}`);
  return node;
}

export function renderedOf(tree: Root, text: string, labels: Labels): Rendered {
  takeAlertsIn(tree);
  const prefix = nonce();
  const marks = new Map<string, Mark>();
  const mark = (element: Element, what: Mark) => {
    const key = `${prefix}-${marks.size}`;
    marks.set(key, what);
    element.properties.dataSpot = key;
    return element;
  };
  const markOf = (element: ElementContent | undefined) => {
    const key = element?.type === "element" ? element.properties.dataSpot : undefined;
    return typeof key === "string" ? marks.get(key) : undefined;
  };
  const hast = toHast(tree, {
    allowDangerousHtml: true,
    // hast-util-sanitize puts GitHub's prefix before each id, once.
    clobberPrefix: "",
    footnoteLabel: labels.footnotes,
    footnoteBackLabel: (reference, again) =>
      labels.backToReference(reference + 1, again > 1 ? again : undefined),
    handlers: handlersOf(mark, markOf, new GithubSlugger(), labels.readYaml),
  });
  const parsed = rootOf(raw(hast, { file: new VFile(text) }));
  const blocks = leavesIn(tree).filter((leaf): leaf is Html => leaf.type === "html");
  markRaw(parsed, blocks, mark);
  const clean = rootOf(sanitize(parsed, SCHEMA));
  return { tree: clean, ...keptIn(clean, marks) };
}
