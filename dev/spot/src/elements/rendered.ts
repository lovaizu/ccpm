// How Markdown, as GitHub reads it, turns into the elements that the page shows, as GitHub turns it
// into HTML: each node of the syntax tree into its HTML element by mdast-util-to-hast, the raw HTML
// among it parsed by hast-util-raw, and the whole sanitized by hast-util-sanitize, whose default
// schema is GitHub's, so that no script, no handler of an event, no frame and no style of the text
// reaches the page. Each element that the page shows its own way carries a mark, which names what
// it is: a leaf block, as leaves.ts tells them, an item of a list, a table's cell, a formula, or an
// alert.
import GithubSlugger from "github-slugger";
import type { Element, ElementContent, Nodes as HastNodes, Root as HastRoot } from "hast";
import { raw } from "hast-util-raw";
import { defaultSchema, sanitize, type Schema } from "hast-util-sanitize";
import type {
  Blockquote,
  Code,
  Heading,
  Html,
  List,
  ListItem,
  Nodes,
  Paragraph,
  Parents,
  Root,
  Table,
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

/** The kinds of GitHub's alerts, as a quote's first line names one, `[!NOTE]` and the others. */
export type AlertKind = "note" | "tip" | "important" | "warning" | "caution";

/**
 * What a marked element is: a leaf block, `tight` where it's a paragraph of an item of a tight
 * list, which GitHub shows with no room around it, and `inside` where the element is one of the
 * raw HTML of the leaf that stays with its parent, such as `<summary>`, so that what the page puts
 * around a leaf goes inside it; an item of a list, by the line and the column that it starts at,
 * each counted from 1; a table's cell, by the line of the text that its row comes from,
 * counted from 1, its column, counted from 1, and the plain text of its column's header and its
 * own; a formula within a line, by its TeX; or an alert of its kind.
 */
export type Mark =
  | { kind: "leaf"; leaf: Leaf; tight: boolean; inside: boolean }
  | { kind: "item"; start: { line: number; column: number } }
  | { kind: "cell"; line: number; column: number; header: string; text: string }
  | { kind: "formula"; tex: string }
  | { kind: "alert"; alert: AlertKind };

/**
 * The elements of a Markdown text: `tree`, its elements as hast names them, sanitized; `marks`, what
 * each marked element is, by its `dataSpot`; and `shown`, each leaf block of the text that shows,
 * in its order down the text, as a block may show nothing, as a comment of raw HTML does.
 */
export type Rendered = { tree: HastRoot; marks: Map<string, Mark>; shown: Leaf[] };

/**
 * The words that the elements hold, in the language in use: the name of the footnotes, and the
 * label of the link back from a footnote to its reference, by the reference's number and, where the
 * footnote is referred to more than once, which reference of it, from 2; and `readYaml`, which
 * reads YAML into its values, where it has come, so that front matter shows as a table.
 */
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
const ALERT = /^\[!(note|tip|important|warning|caution)\][ \t]*(?:\r?\n|$)/i;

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

// Gives a nonce, which the marks of one text start with.
function nonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Whether the items of `list`, or `item` alone where it lies in no list, are loose, as
// mdast-util-to-hast reads it, which GitHub shows with room between them.
function isLoose(list: Parents | undefined, item: ListItem): boolean {
  const looseItem = (each: ListItem) => each.spread ?? each.children.length > 1;
  if (list?.type !== "list") return looseItem(item);
  return (list as List).spread === true || (list as List).children.some(looseItem);
}

// The quote `node` without its first line, and the kind of alert that the line names, or undefined
// where it's no alert. A first paragraph left empty goes too.
function alertOf(node: Blockquote): { alert: AlertKind; rest: Blockquote } | undefined {
  const [first, ...others] = node.children;
  if (first?.type !== "paragraph") return undefined;
  const [lead, ...after] = first.children;
  if (lead?.type !== "text") return undefined;
  const found = ALERT.exec(lead.value);
  if (found === null) return undefined;
  const value = lead.value.slice(found[0].length);
  const children = value === "" ? after : [{ ...lead, value }, ...after];
  const paragraph: Paragraph = { ...first, children };
  return {
    alert: (
      found[1] ?? /* istanbul ignore next -- ALERT always captures the kind */ "note"
    ).toLowerCase() as AlertKind,
    rest: { ...node, children: children.length === 0 ? others : [paragraph, ...others] },
  };
}

// An element of `tagName` in place of `node`, empty, as the page shows what it stands for its own
// way.
function emptyFor(state: State, node: Nodes, tagName: string): Element {
  const element: Element = { type: "element", tagName, properties: {}, children: [] };
  state.patch(node, element);
  return element;
}

// The handlers that turn each node of mdast into hast, as mdast-util-to-hast's own do, each mark
// put on the element by `mark`, each heading given GitHub's id by `slugger`.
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
      element.properties.id = slugger.slug(toString(node));
      return leaf(element, node);
    },
    thematicBreak: (state: State, node: ThematicBreak) =>
      leaf(defaultHandlers.thematicBreak(state, node), node),
    table: (state: State, node: Table) => leaf(defaultHandlers.table(state, node), node),
    tableRow: (state: State, node: TableRow, parent: Parents | undefined) => {
      const element = defaultHandlers.tableRow(state, node, parent);
      const cells = element.children.filter((child) => child.type === "element");
      const header = parent?.type === "table" ? (parent as Table).children[0] : undefined;
      node.children.forEach((cell, index) => {
        const target = cells[index];
        if (target === undefined) return;
        mark(target, {
          kind: "cell",
          line: node.position?.start.line ?? 1,
          column: index + 1,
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
    // A code block, or a block of math, shows as the page draws it, from its node.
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
      const start = {
        line:
          node.position?.start.line ?? /* istanbul ignore next -- treeOf() places each node */ 1,
        column:
          node.position?.start.column ?? /* istanbul ignore next -- treeOf() places each node */ 1,
      };
      return state.applyData(node, mark(element, { kind: "item", start }));
    },
    blockquote: (state: State, node: Blockquote) => {
      const found = alertOf(node);
      if (found === undefined) return defaultHandlers.blockquote(state, node);
      const element = defaultHandlers.blockquote(state, found.rest);
      element.tagName = "div";
      return mark(element, { kind: "alert", alert: found.alert });
    },
  };
}

// Marks each element of raw HTML that lies whole in one of `blocks`, the blocks of raw HTML among
// the leaves, outermost first, as a leaf of that block, so that a block of raw HTML shows as a leaf
// too, as many of them as its outermost elements, where it opens or closes an element that holds
// other blocks, such as `<details>`.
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

// The marks of `tree` among `marks` that it still holds, as the sanitizing may take an element
// away, and the leaves that they show, in their order down the text.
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

/**
 * Gives the elements of `tree`, the syntax tree of `text`, as GitHub turns Markdown into HTML, with
 * the words of `labels`, as Rendered says. A link of a footnote and each heading's id are GitHub's:
 * the heading `## Get started` takes `user-content-get-started`, and the second of the same name
 * `user-content-get-started-1`.
 */
export function renderedOf(tree: Root, text: string, labels: Labels): Rendered {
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
  const parsed = raw(hast, { file: new VFile(text) }) as HastRoot;
  const blocks = leavesIn(tree).filter((leaf): leaf is Html => leaf.type === "html");
  markRaw(parsed, blocks, mark);
  const clean = sanitize(parsed, SCHEMA) as HastRoot;
  return { tree: clean, ...keptIn(clean, marks) };
}
