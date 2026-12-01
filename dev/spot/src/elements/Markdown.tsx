// How Markdown reads on the page, as Claude Code writes its answers, and a file of the repository is
// written, in GitHub's Markdown: headings, lists, emphasis, code, quotes, tables and links rendered
// in the chrome's type, each built as an element of its own, so that no text of the Markdown reaches
// the page as HTML, and each leaf block, as leaves.ts tells them, each table's cell, and each image
// shown as the caller asks.
import type { JSX } from "@solidjs/web";
import type { Image, ImageReference, List, ListItem, Nodes, Root, Table } from "mdast";
import { toString } from "mdast-util-to-string";
import { createMemo, For } from "solid-js";
import CodeBlock from "./CodeBlock";
import { isLeaf, type Leaf, treeOf } from "./leaves";

/**
 * What shows in place of a leaf block: given the leaf and a function that gives it as Markdown
 * renders it.
 */
export type ShowLeaf = (leaf: Leaf, rendered: () => JSX.Element) => JSX.Element;

/**
 * What shows in a table's cell in place of its content: given the cell, by the line of the text that
 * its row comes from, counted from 1, its column, counted from 1, and the plain text of its column's
 * header and its own, and a function that gives its content as Markdown renders it.
 */
export type ShowCell = (
  cell: { line: number; column: number; header: string; text: string },
  rendered: () => JSX.Element,
) => JSX.Element;

/**
 * What shows in place of an image: given the address that it names, as the Markdown writes it, its
 * alt text, and its title, or undefined where it has none.
 */
export type ShowImage = (image: {
  url: string;
  alt: string;
  title: string | undefined;
}) => JSX.Element;

// How the caller shows each leaf block, each table's cell, and each image, or undefined where it
// shows each as rendered and each image as its alt text; and the address of each definition that an
// image may name, by its identifier, as mdast names them.
type How = {
  leaf?: ShowLeaf;
  cell?: ShowCell;
  image?: ShowImage;
  definitions: Map<string, string>;
};

// The addresses a link may lead to: another site's page, which opens in a tab of its own, or mail.
// A link to a path, such as a file of the repository, would load it in place of spot's page, so it
// shows as its text.
const LEADS = /^(?:https?:|mailto:)/i;

// The size of each heading's level, from 1. A heading shows as bold text, not as a heading of the
// page, as it takes no place in the page's outline.
const HEADINGS = ["text-title", "text-title", "text-body", "text-body", "text-body", "text-body"];

// Each function below takes `how`, how the caller shows a leaf block and an image, and hands it
// down to the nodes inside.

function all(nodes: Nodes[], how: How): JSX.Element {
  return <For each={nodes}>{(node) => one(node, how)}</For>;
}

// The children of a block that holds blocks, each leaf among them shown as `how.leaf` gives it. Raw HTML
// is a leaf here alone, as inside a paragraph it's a run of the paragraph's text.
function blocks(nodes: Nodes[], how: How): JSX.Element {
  const leaf = how.leaf;
  if (leaf === undefined) return all(nodes, how);
  return (
    <For each={nodes}>
      {(node) => (isLeaf(node) ? leaf(node, () => one(node, how)) : one(node, how))}
    </For>
  );
}

function list(node: List, how: How): JSX.Element {
  const items = all(node.children, how);
  return node.ordered === true ? (
    <ol class="list-decimal pl-5" start={node.start ?? 1}>
      {items}
    </ol>
  ) : (
    <ul class="list-disc pl-5">{items}</ul>
  );
}

// A list's item. A task's box stands at the start of its item's first paragraph, on the line of its
// text, inside the paragraph's element, so that it stays there where `how.leaf` wraps the paragraph.
function item(node: ListItem, how: How): JSX.Element {
  const [first, ...rest] = node.children;
  const checked = node.checked;
  if (typeof checked !== "boolean" || first?.type !== "paragraph") {
    return <li>{blocks(node.children, how)}</li>;
  }
  const lead = () => (
    <p>
      <input type="checkbox" class="mr-1" checked={checked} disabled />
      {all(first.children, how)}
    </p>
  );
  return (
    <li>
      {how.leaf === undefined ? lead() : how.leaf(first, lead)}
      {blocks(rest, how)}
    </li>
  );
}

// A table, each cell's content as `how.cell` gives it. A cell's height is a pixel, at least, so that
// what fills it takes its row's height, whichever cell of the row is the tallest.
function table(node: Table, how: How): JSX.Element {
  const header = node.children[0];
  return (
    <div class="overflow-x-auto">
      <table class="border-collapse">
        <For each={node.children}>
          {(row) => (
            <tr>
              <For each={row.children}>
                {(cell, column) => {
                  const rendered = () => <div class="px-2 py-1">{all(cell.children, how)}</div>;
                  const info = () => ({
                    line: row.position?.start.line ?? 1,
                    column: column() + 1,
                    header: toString(header?.children[column()]),
                    text: toString(cell),
                  });
                  return (
                    <td
                      class="h-px border border-rule p-0"
                      style={{ "text-align": node.align?.[column()] ?? undefined }}
                    >
                      {how.cell === undefined ? rendered() : how.cell(info(), rendered)}
                    </td>
                  );
                }}
              </For>
            </tr>
          )}
        </For>
      </table>
    </div>
  );
}

// An image, as the caller shows it, or as its alt text where the caller gives no way, as an image of
// another site would load from it, and the page loads nothing from other sites. A reference names
// its address by a definition's identifier.
function image(node: Image | ImageReference, how: How): JSX.Element {
  const alt = node.alt ?? "";
  const url = node.type === "image" ? node.url : how.definitions.get(node.identifier);
  if (how.image === undefined || url === undefined) return alt;
  const title = node.type === "image" ? (node.title ?? undefined) : undefined;
  return how.image({ url, alt, title });
}

// The address of each definition in `tree`, by its identifier, the first of each, as CommonMark
// takes it.
function definitionsOf(tree: Root): Map<string, string> {
  const definitions = new Map<string, string>();
  const visit = (node: Nodes) => {
    if (node.type === "definition" && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url);
    }
    if ("children" in node) node.children.forEach(visit);
  };
  visit(tree);
  return definitions;
}

// Each kind of node of the syntax tree, as mdast names it, the parent's children in their order.
function one(node: Nodes, how: How): JSX.Element {
  switch (node.type) {
    case "root":
      return <div class="flex flex-col gap-2">{blocks(node.children, how)}</div>;
    case "paragraph":
      return <p>{all(node.children, how)}</p>;
    case "heading":
      return <p class={`font-semibold ${HEADINGS[node.depth - 1]}`}>{all(node.children, how)}</p>;
    case "list":
      return list(node, how);
    case "listItem":
      return item(node, how);
    case "blockquote":
      return (
        <blockquote class="border-l-2 border-rule pl-3 text-ink-muted">
          {blocks(node.children, how)}
        </blockquote>
      );
    case "code":
      return <CodeBlock>{node.value}</CodeBlock>;
    case "inlineCode":
      return <code>{node.value}</code>;
    case "emphasis":
      return <em>{all(node.children, how)}</em>;
    case "strong":
      return <strong class="font-semibold">{all(node.children, how)}</strong>;
    case "delete":
      return <del>{all(node.children, how)}</del>;
    case "link":
      return LEADS.test(node.url) ? (
        <a href={node.url} target="_blank" rel="noreferrer">
          {all(node.children, how)}
        </a>
      ) : (
        all(node.children, how)
      );
    case "table":
      return table(node, how);
    case "thematicBreak":
      return <hr />;
    case "break":
      return <br />;
    case "image":
    case "imageReference":
      return image(node, how);
    case "text":
    case "html":
      return node.value;
    case "footnoteDefinition":
      return blocks(node.children, how);
    case "linkReference":
    case "tableRow":
    case "tableCell":
      return all(node.children, how);
    default:
      // A definition or a footnote's reference shows nothing in its place.
      return undefined;
  }
}

/**
 * Shows `text`, Markdown as GitHub reads it, rendered, its raw HTML shown as the text it is. Where
 * `leaf` is given, each leaf block shows as `leaf` gives it, the leaf's `position` naming the lines
 * of `text` it comes from, counted from 1, and where `cell` is given, each table's cell shows what
 * `cell` gives in place of its content. Each image, one that names its address or one that names a
 * definition's, shows as `image` gives it, or as its alt text where `image` isn't given.
 */
export default function Markdown(props: {
  text: string;
  leaf?: ShowLeaf;
  cell?: ShowCell;
  image?: ShowImage;
}) {
  const tree = createMemo(() => treeOf(props.text));
  return (
    <div class="break-words">
      {one(tree(), {
        leaf: props.leaf,
        cell: props.cell,
        image: props.image,
        definitions: definitionsOf(tree()),
      })}
    </div>
  );
}
