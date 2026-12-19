// How the parts of a JSON file look on the page as a document, and how the user picks each part for
// a comment on its path and lines.
import { dynamic, type JSX } from "@solidjs/web";
import { For, type ParentProps, Show } from "solid-js";
import Pickable from "../../../elements/Pickable";
import { classOf } from "../../../elements/prose";
import type { LineRange } from "../../../state/feedback";
import { MarkdownSheet } from "../../sheet/PickedMarkdown";
import type { Part } from "./document";
import type { Scalar } from "./parse";

type Placed = Pick<Part, "path" | "linesFrom1">;

type Picking = {
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
};

function rangeOf(part: Placed): LineRange {
  return { ...part.linesFrom1, ...(part.path !== undefined && { jsonPath: part.path }) };
}

function isSelected(part: Placed, picking: Picking): boolean {
  const selected = picking.selected;
  return (
    selected !== undefined &&
    selected.jsonPath === part.path &&
    selected.start === part.linesFrom1.start &&
    selected.end === part.linesFrom1.end
  );
}

function Frame(props: ParentProps<{ part: Placed; picking: Picking; kind: "block" | "cell" }>) {
  return (
    <Pickable
      kind={props.kind}
      linesFrom1={props.part.linesFrom1}
      jsonPath={props.part.path}
      selected={isSelected(props.part, props.picking)}
      onPick={() => props.picking.onPick(rangeOf(props.part))}
    >
      {props.children}
    </Pickable>
  );
}

function Heading(props: { level: number; name: string }) {
  const Tag = dynamic(() => `h${props.level}`);
  return <Tag class={classOf(`h${props.level}`, "document")}>{props.name}</Tag>;
}

// An item that is one value or one paragraph shows it as the item's own text, as both name the same
// place in the file.
function Item(props: { parts: Part[]; picking: Picking }) {
  const only = () => (props.parts.length === 1 ? props.parts[0] : undefined);
  return (
    <Show
      when={only()?.type === "value" || only()?.type === "paragraph"}
      fallback={<Parts parts={props.parts} picking={props.picking} />}
    >
      <span class="whitespace-pre-wrap">{textOf(only())}</span>
    </Show>
  );
}

// An empty string shows as JSON writes it, as nothing after a name reads as a value left out.
function shownOf(value: Scalar): string {
  return value.type === "string" && value.text === "" ? '""' : value.text;
}

function textOf(part: Part | undefined): string {
  if (part?.type === "value") return shownOf(part.value);
  return part?.type === "paragraph" ? part.text : "";
}

// Each part is drawn once, as the parts of a changed file are new parts that draw anew.
function contentOf(part: Part, picking: Picking): JSX.Element {
  switch (part.type) {
    case "heading":
      return (
        <>
          <Heading level={part.level} name={part.name} />
          <Parts parts={part.parts} picking={picking} />
        </>
      );
    case "pair":
      return (
        <dl class="mb-1 flex gap-3">
          <dt class="font-semibold">{part.name}</dt>
          <dd class="whitespace-pre-wrap">{shownOf(part.value)}</dd>
        </dl>
      );
    case "value":
      return <p class={classOf("p", "document")}>{shownOf(part.value)}</p>;
    case "paragraph":
      return <p class={[classOf("p", "document"), "whitespace-pre-wrap"]}>{part.text}</p>;
    case "table":
      return (
        <div class={classOf("table.frame", "document")}>
          <table class={classOf("table", "document")}>
            <thead>
              <tr class={classOf("tr", "document")}>
                <For each={part.columns}>
                  {(column) => <th class={classOf("th", "document")}>{column}</th>}
                </For>
              </tr>
            </thead>
            <tbody>
              <For each={part.rows}>
                {(row) => (
                  // A frame for a selection across the row's cells and for the row's threads, as a
                  // row has no element of its own to pick.
                  <tr
                    class={classOf("tr", "document")}
                    data-line={row.linesFrom1.start}
                    data-start={row.linesFrom1.start}
                    data-end={row.linesFrom1.end}
                    data-json-path={row.path}
                  >
                    <For each={row.cells}>
                      {(cell) => (
                        <td class={classOf("td.cell", "document")}>
                          <Frame part={cell} picking={picking} kind="cell">
                            <div class={classOf("td.content", "document")}>
                              {shownOf(cell.value)}
                            </div>
                          </Frame>
                        </td>
                      )}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      );
    case "list":
      return (
        <ul class={classOf("ul", "document")}>
          <For each={part.items}>
            {(item) => (
              <li class={classOf("li", "document")}>
                <Frame part={item} picking={picking} kind="cell">
                  <Item parts={item.parts} picking={picking} />
                </Frame>
              </li>
            )}
          </For>
        </ul>
      );
  }
}

// A list takes no number of its own, as in a Markdown file, since its number would lie on its first
// item's.
function kindOf(part: Part): "block" | "cell" {
  return part.type === "list" ? "cell" : "block";
}

function Parts(props: { parts: Part[]; picking: Picking }) {
  return (
    <For each={props.parts}>
      {(part) => (
        <Frame part={part} picking={props.picking} kind={kindOf(part)}>
          {contentOf(part, props.picking)}
        </Frame>
      )}
    </For>
  );
}

export default function JsonDocument(props: {
  path: string;
  parts: Part[];
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}): JSX.Element {
  const picking: Picking = {
    get selected() {
      return props.selected;
    },
    onPick: (range) => props.onPick(range),
  };
  return (
    <MarkdownSheet path={props.path}>
      <div class={classOf("root", "document")}>
        <Parts parts={props.parts} picking={picking} />
      </div>
    </MarkdownSheet>
  );
}
