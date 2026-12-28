import type { JSX } from "@solidjs/web";
import type { ParentProps } from "solid-js";
import LineNumber from "./LineNumber";

type Kind = "line" | "block" | "code" | "cell";

const FRAME: Record<Kind, string> = {
  line: "flex hover:relative hover:z-1",
  block: "rounded-control",
  code: "min-h-[1lh]",
  cell: "h-full",
};

const CONTENT: Record<Kind, string> = {
  line: "flex-1 pr-4 whitespace-pre",
  block: "",
  code: "",
  cell: "h-full",
};

const GLOW_ON_INNERMOST = "[&:hover:not(:has([data-line]:hover))]:shadow-glow";

type Picked = {
  linesFrom1: { start: number; end: number };
  jsonPath?: string;
  selected: boolean;
  onPick: (event: MouseEvent) => void;
};

function pickUnlessTextSelected(props: Picked) {
  return (event: MouseEvent) => {
    if (getSelection()?.isCollapsed === false) return;
    event.stopPropagation();
    props.onPick(event);
  };
}

function numberOf(props: Picked, kind: Kind) {
  return (
    <LineNumber
      class={kind === "line" ? "shrink-0" : "absolute left-0"}
      linesFrom1={props.linesFrom1}
      selected={props.selected}
      onClick={(event) => {
        event.stopPropagation();
        props.onPick(event);
      }}
    />
  );
}

export default function Pickable(props: ParentProps<Picked & { kind?: Kind }>) {
  const kind = () => props.kind ?? "line";
  return (
    <div
      class={[FRAME[kind()], GLOW_ON_INNERMOST, { "bg-mark": props.selected }]}
      data-line={props.linesFrom1.start}
    >
      {kind() === "cell" ? undefined : numberOf(props, kind())}
      <div
        class={["cursor-pointer", CONTENT[kind()]]}
        data-start={props.linesFrom1.start}
        data-end={props.linesFrom1.end}
        data-json-path={props.jsonPath}
        onClick={pickUnlessTextSelected(props)}
      >
        {props.children}
      </div>
    </div>
  );
}

export function PickableGroup(
  props: Picked & { class: string; children: (number: JSX.Element) => JSX.Element },
) {
  return (
    <div
      class={[
        FRAME.block,
        GLOW_ON_INNERMOST,
        "cursor-pointer",
        props.class,
        { "bg-mark": props.selected },
      ]}
      data-line={props.linesFrom1.start}
      data-start={props.linesFrom1.start}
      data-end={props.linesFrom1.end}
      data-json-path={props.jsonPath}
      onClick={pickUnlessTextSelected(props)}
    >
      {props.children(numberOf(props, "block"))}
    </div>
  );
}
