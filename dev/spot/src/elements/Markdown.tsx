// How Markdown reads on the page, as Claude Code writes its answers in GitHub's Markdown: headings,
// lists, emphasis, code, quotes, tables and links rendered in the chrome's type, each built as an
// element of its own, so that no text of the answer reaches the page as HTML.
import type { JSX } from "@solidjs/web";
import type { List, Nodes, Table } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import { createMemo, For } from "solid-js";

// The addresses a link may lead to: another site's page, which opens in a tab of its own, or mail.
// A link to a path, such as a file of the repository, would load it in place of spot's page, so it
// shows as its text.
const LEADS = /^(?:https?:|mailto:)/i;

// The size of each heading's level, from 1. A heading of an answer shows as bold text, not as a
// heading of the page, as it takes no place in the page's outline.
const HEADINGS = ["text-title", "text-title", "text-body", "text-body", "text-body", "text-body"];

function all(nodes: Nodes[]): JSX.Element {
  return <For each={nodes}>{(node) => one(node)}</For>;
}

function list(node: List): JSX.Element {
  const items = all(node.children);
  return node.ordered === true ? (
    <ol class="list-decimal pl-5" start={node.start ?? 1}>
      {items}
    </ol>
  ) : (
    <ul class="list-disc pl-5">{items}</ul>
  );
}

function table(node: Table): JSX.Element {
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
                    {all(cell.children)}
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
function one(node: Nodes): JSX.Element {
  switch (node.type) {
    case "root":
      return <div class="flex flex-col gap-2">{all(node.children)}</div>;
    case "paragraph":
      return <p>{all(node.children)}</p>;
    case "heading":
      return <p class={`font-semibold ${HEADINGS[node.depth - 1]}`}>{all(node.children)}</p>;
    case "list":
      return list(node);
    case "listItem":
      return (
        // A task's box stands at the start of its item's first paragraph.
        <li class="[&>p:first-of-type]:inline">
          {node.checked === null || node.checked === undefined ? undefined : (
            <input type="checkbox" class="mr-1" checked={node.checked} disabled />
          )}
          {all(node.children)}
        </li>
      );
    case "blockquote":
      return (
        <blockquote class="border-l-2 border-rule pl-3 text-ink-muted">
          {all(node.children)}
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
      return <em>{all(node.children)}</em>;
    case "strong":
      return <strong class="font-semibold">{all(node.children)}</strong>;
    case "delete":
      return <del>{all(node.children)}</del>;
    case "link":
      return LEADS.test(node.url) ? (
        <a href={node.url} target="_blank" rel="noreferrer">
          {all(node.children)}
        </a>
      ) : (
        all(node.children)
      );
    case "table":
      return table(node);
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
    case "linkReference":
    case "footnoteDefinition":
    case "tableRow":
    case "tableCell":
      return all(node.children);
    default:
      // A definition or a footnote's reference shows nothing in its place.
      return undefined;
  }
}

/** Shows `text`, Markdown as GitHub reads it, rendered, its raw HTML shown as the text it is. */
export default function Markdown(props: { text: string }) {
  const tree = createMemo(() =>
    fromMarkdown(props.text, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] }),
  );
  return <div class="break-words">{one(tree())}</div>;
}
