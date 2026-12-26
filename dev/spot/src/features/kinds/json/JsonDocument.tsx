// How the parts of a JSON file look on the page as a document, and how the user picks each part for
// a comment on its path and lines.
import { dynamic, type JSX } from "@solidjs/web";
import { createMemo, For, type ParentProps, Show } from "solid-js";
import Pickable, { PickableGroup } from "../../../elements/Pickable";
import { classOf } from "../../../elements/prose";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";
import { MarkdownSheet, type PickedFile } from "../../sheet/PickedMarkdown";
import { type Leaf, type Part, type Placed, withPathNow } from "./document";

type Pair = Extract<Part, { type: "pair" }>;

type TablePart = Extract<Part, { type: "table" }>;

type ListPart = Extract<Part, { type: "list" }>;

type Run = Exclude<Part, Pair> | Pair[];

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

// The document's headings start one level below the pane's heading that names the file, as the
// page's title is its first, so that no level is skipped.
const PANE_HEADING_LEVEL = 2;

// A level deeper than HTML's sixth is no heading, as ARIA's levels above 6 trouble screen readers,
// and shows as a bold label, as Redoc shows deep nesting.
const DEEPEST_HEADING_LEVEL = 6;

// The deepest level that keeps Markdown's size for its heading. Each deeper one takes one size
// between the text's and this level's, as more sizes would leave too little between the deepest
// and a pair's bold name, and the content's indent behind a line shows each level instead.
const LAST_SIZED_HEADING_LEVEL = 3;

// One narrow step beside the line for each level, so that a deep file in a narrow pane keeps room
// for its words, as the line already shows the level.
const TITLED_CONTENT = "mb-4 border-l-2 border-rule pl-3 [&>:last-child]:mb-0";

function headingClassOf(level: number): string {
  return classOf(level > LAST_SIZED_HEADING_LEVEL ? "h.deep" : `h${level}`, "document");
}

function Heading(props: { level: number; name: string }) {
  const Tag = dynamic(() => `h${props.level}`);
  return <Tag class={headingClassOf(props.level)}>{props.name}</Tag>;
}

function Titled(props: { depth: number; name: string; parts: Part[]; picking: Picking }) {
  const level = () => PANE_HEADING_LEVEL + props.depth;
  return (
    <>
      <Show
        when={level() <= DEEPEST_HEADING_LEVEL}
        fallback={<div class={headingClassOf(level())}>{props.name}</div>}
      >
        <Heading level={level()} name={props.name} />
      </Show>
      <div class={TITLED_CONTENT}>
        <Parts parts={props.parts} picking={props.picking} />
      </div>
    </>
  );
}

// An item that is one value or one paragraph shows it as the item's own text, as both name the same
// place in the file.
function Item(props: { parts: Part[]; picking: Picking }) {
  const text = () => (props.parts.length === 1 ? textOf(props.parts[0]) : undefined);
  return (
    <Show
      when={text() !== undefined}
      fallback={<Parts parts={props.parts} picking={props.picking} />}
    >
      <span class="whitespace-pre-wrap">{text()}</span>
    </Show>
  );
}

// An empty string shows as JSON writes it, as nothing after a name reads as a value left out.
function shownOf(value: Leaf): string {
  return value.type === "string" && value.text === "" ? '""' : value.text;
}

function textOf(part: Part | undefined): string | undefined {
  if (part?.type === "value") return shownOf(part.value);
  return part?.type === "paragraph" ? part.text : undefined;
}

function Table(props: { table: TablePart; picking: Picking }) {
  return (
    <div class={classOf("table.frame", "document")}>
      <table class={classOf("table", "document")}>
        <thead>
          <tr class={classOf("tr", "document")}>
            <For each={props.table.columns}>
              {(column) => <th class={classOf("th", "document")}>{column}</th>}
            </For>
          </tr>
        </thead>
        <tbody>
          <For each={props.table.rows}>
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
                      <Frame part={cell} picking={props.picking} kind="cell">
                        <div class={classOf("td.content", "document")}>{shownOf(cell.value)}</div>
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
}

function List(props: { list: ListPart; picking: Picking }) {
  return (
    <ul class={classOf("ul.json", "document")}>
      <For each={props.list.items}>
        {(item) => (
          <li class={classOf("li", "document")}>
            <Frame part={item} picking={props.picking} kind="cell">
              <Item parts={item.parts} picking={props.picking} />
            </Frame>
          </li>
        )}
      </For>
    </ul>
  );
}

// Each part is drawn once, as the parts of a changed file are new parts that draw anew.
function contentOf(part: Exclude<Part, Pair>, picking: Picking): JSX.Element {
  switch (part.type) {
    case "heading":
      return <Titled depth={part.depth} name={part.name} parts={part.parts} picking={picking} />;
    case "value":
      return <p class={classOf("p", "document")}>{shownOf(part.value)}</p>;
    case "paragraph":
      return <p class={[classOf("p", "document"), "whitespace-pre-wrap"]}>{part.text}</p>;
    case "table":
      return <Table table={part} picking={picking} />;
    case "list":
      return <List list={part} picking={picking} />;
  }
}

// A list takes no number of its own, as in a Markdown file, since its number would lie on its first
// item's.
function kindOf(part: Part): "block" | "cell" {
  return part.type === "list" ? "cell" : "block";
}

// The pairs that stand together are one description list, so that a screen reader tells how many
// it holds.
function runsOf(parts: Part[]): Run[] {
  const runs: Run[] = [];
  for (const part of parts) {
    const last = runs.at(-1);
    if (part.type !== "pair") runs.push(part);
    else if (Array.isArray(last)) last.push(part);
    else runs.push([part]);
  }
  return runs;
}

function Pairs(props: { pairs: Pair[]; picking: Picking }) {
  return (
    <dl class="mb-1 flex flex-col gap-1">
      <For each={props.pairs}>
        {(pair) => (
          <PickableGroup
            class="flex gap-3"
            linesFrom1={pair.linesFrom1}
            jsonPath={pair.path}
            selected={isSelected(pair, props.picking)}
            onPick={() => props.picking.onPick(rangeOf(pair))}
          >
            {(number) => (
              <>
                <dt>
                  {number}
                  <span class="font-semibold">{pair.name}</span>
                </dt>
                <dd class="whitespace-pre-wrap">{shownOf(pair.value)}</dd>
              </>
            )}
          </PickableGroup>
        )}
      </For>
    </dl>
  );
}

function Parts(props: { parts: Part[]; picking: Picking }) {
  return (
    <For each={runsOf(props.parts)}>
      {(run) =>
        Array.isArray(run) ? (
          <Pairs pairs={run} picking={props.picking} />
        ) : (
          <Frame part={run} picking={props.picking} kind={kindOf(run)}>
            {contentOf(run, props.picking)}
          </Frame>
        )
      }
    </For>
  );
}

export default function JsonDocument(props: {
  file: PickedFile;
  parts: Part[];
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}): JSX.Element {
  const selected = createMemo(() => props.selected && withPathNow(props.selected, props.parts));
  const picking: Picking = {
    get selected() {
      return selected();
    },
    onPick: (range) => props.onPick(range),
  };
  return (
    <MarkdownSheet file={props.file}>
      <div class={classOf("root", "document")}>
        <Parts parts={props.parts} picking={picking} />
      </div>
    </MarkdownSheet>
  );
}
