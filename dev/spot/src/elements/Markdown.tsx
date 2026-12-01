// How Markdown reads on the page, as Claude Code writes its answers, and a file of the repository is
// written, in GitHub's Markdown: headings, lists, emphasis, code, quotes, tables and links rendered
// in the chrome's type, each built as an element of its own, so that no text of the Markdown reaches
// the page as HTML; and which of its blocks are leaves, those that hold no other block.
import type { JSX } from "@solidjs/web";
import type {
  Code,
  Heading,
  Html,
  List,
  ListItem,
  Nodes,
  Paragraph,
  Root,
  Table,
  ThematicBreak,
} from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import { createMemo, For } from "solid-js";

/**
 * A leaf block, as CommonMark names a block that holds no other block, a table of GitHub's counted
 * among them: a paragraph, a heading, a code block, a thematic break, a block of raw HTML, or a
 * table. A list's items and a quote hold leaves, so each text of the Markdown lies in one leaf.
 */
export type Leaf = Paragraph | Heading | Code | ThematicBreak | Html | Table;

/**
 * What shows in place of a leaf block: given the leaf and a function that gives it as Markdown
 * renders it.
 */
export type ShowLeaf = (leaf: Leaf, rendered: () => JSX.Element) => JSX.Element;

const LEAVES: ReadonlySet<string> = new Set([
  "paragraph",
  "heading",
  "code",
  "thematicBreak",
  "html",
  "table",
]);

// The addresses a link may lead to: another site's page, which opens in a tab of its own, or mail.
// A link to a path, such as a file of the repository, would load it in place of spot's page, so it
// shows as its text.
const LEADS = /^(?:https?:|mailto:)/i;

// The size of each heading's level, from 1. A heading shows as bold text, not as a heading of the
// page, as it takes no place in the page's outline.
const HEADINGS = ["text-title", "text-title", "text-body", "text-body", "text-body", "text-body"];

// Each function below takes `show`, how the caller shows a leaf block, or undefined where it shows
// each as rendered, and hands it down to the blocks inside.

function all(nodes: Nodes[], show: ShowLeaf | undefined): JSX.Element {
  return <For each={nodes}>{(node) => one(node, show)}</For>;
}

// The children of a block that holds blocks, each leaf among them shown as `show` gives it. Raw HTML
// is a leaf here alone, as inside a paragraph it's a run of the paragraph's text.
function blocks(nodes: Nodes[], show: ShowLeaf | undefined): JSX.Element {
  if (show === undefined) return all(nodes, show);
  return (
    <For each={nodes}>
      {(node) =>
        LEAVES.has(node.type) ? show(node as Leaf, () => one(node, show)) : one(node, show)
      }
    </For>
  );
}

function list(node: List, show: ShowLeaf | undefined): JSX.Element {
  const items = all(node.children, show);
  return node.ordered === true ? (
    <ol class="list-decimal pl-5" start={node.start ?? 1}>
      {items}
    </ol>
  ) : (
    <ul class="list-disc pl-5">{items}</ul>
  );
}

// A list's item. A task's box stands at the start of its item's first paragraph, on the line of its
// text, inside the paragraph's element, so that it stays there where `show` wraps the paragraph.
function item(node: ListItem, show: ShowLeaf | undefined): JSX.Element {
  const [first, ...rest] = node.children;
  const checked = node.checked;
  if (typeof checked !== "boolean" || first?.type !== "paragraph") {
    return <li>{blocks(node.children, show)}</li>;
  }
  const lead = () => (
    <p>
      <input type="checkbox" class="mr-1" checked={checked} disabled />
      {all(first.children, show)}
    </p>
  );
  return (
    <li>
      {show === undefined ? lead() : show(first, lead)}
      {blocks(rest, show)}
    </li>
  );
}

function table(node: Table, show: ShowLeaf | undefined): JSX.Element {
  return (
    <div class="overflow-x-auto">
      <table class="border-collapse">
        <For each={node.children}>
          {(row) => (
            <tr>
              <For each={row.children}>
                {(cell, column) => (
                  <td
                    class="border border-rule px-2 py-1"
                    style={{ "text-align": node.align?.[column()] ?? undefined }}
                  >
                    {all(cell.children, show)}
                  </td>
                )}
              </For>
            </tr>
          )}
        </For>
      </table>
    </div>
  );
}

// Each kind of node of the syntax tree, as mdast names it, the parent's children in their order.
function one(node: Nodes, show: ShowLeaf | undefined): JSX.Element {
  switch (node.type) {
    case "root":
      return <div class="flex flex-col gap-2">{blocks(node.children, show)}</div>;
    case "paragraph":
      return <p>{all(node.children, show)}</p>;
    case "heading":
      return <p class={`font-semibold ${HEADINGS[node.depth - 1]}`}>{all(node.children, show)}</p>;
    case "list":
      return list(node, show);
    case "listItem":
      return item(node, show);
    case "blockquote":
      return (
        <blockquote class="border-l-2 border-rule pl-3 text-ink-muted">
          {blocks(node.children, show)}
        </blockquote>
      );
    case "code":
      return (
        <pre class="overflow-x-auto rounded-control bg-hover p-2 font-mono text-code">
          <code class="bg-transparent p-0">{node.value}</code>
        </pre>
      );
    case "inlineCode":
      return <code>{node.value}</code>;
    case "emphasis":
      return <em>{all(node.children, show)}</em>;
    case "strong":
      return <strong class="font-semibold">{all(node.children, show)}</strong>;
    case "delete":
      return <del>{all(node.children, show)}</del>;
    case "link":
      return LEADS.test(node.url) ? (
        <a href={node.url} target="_blank" rel="noreferrer">
          {all(node.children, show)}
        </a>
      ) : (
        all(node.children, show)
      );
    case "table":
      return table(node, show);
    case "thematicBreak":
      return <hr />;
    case "break":
      return <br />;
    // An image of another site would load from it, and the page loads nothing from other sites.
    case "image":
    case "imageReference":
      return node.alt ?? "";
    case "text":
    case "html":
      return node.value;
    case "footnoteDefinition":
      return blocks(node.children, show);
    case "linkReference":
    case "tableRow":
    case "tableCell":
      return all(node.children, show);
    default:
      // A definition or a footnote's reference shows nothing in its place.
      return undefined;
  }
}

// The syntax tree of `text`, Markdown as GitHub reads it.
function treeOf(text: string): Root {
  return fromMarkdown(text, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
}

// The leaves within `node`, in their order down the text.
function leavesIn(node: Nodes): Leaf[] {
  if (LEAVES.has(node.type)) return [node as Leaf];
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

/**
 * Shows `text`, Markdown as GitHub reads it, rendered, its raw HTML shown as the text it is. Where
 * `leaf` is given, each leaf block shows as `leaf` gives it, the leaf's `position` naming the lines
 * of `text` it comes from, counted from 1.
 */
export default function Markdown(props: { text: string; leaf?: ShowLeaf }) {
  const tree = createMemo(() => treeOf(props.text));
  return <div class="break-words">{one(tree(), props.leaf)}</div>;
}
