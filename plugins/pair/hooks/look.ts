// How pairbell's rows look: the band's lines and the point's row.
import type { RenderElement } from "claude-code";
import type { Point } from "./kinds";

function text(content: string, props: Record<string, boolean> = {}): RenderElement {
  return { type: "Text", props, children: [content] };
}

function column(children: RenderElement[]): RenderElement {
  return { type: "Box", props: { flexDirection: "column" }, children };
}

/** Undefined where there is no line, so that no empty row draws. */
export function drawBand(lines: string[]): RenderElement | undefined {
  return lines.length === 0 ? undefined : column(lines.map((line) => text(line)));
}

export function drawPoint(point: Point): RenderElement {
  return column([
    text(point.text),
    ...(point.said.length === 0 ? [] : [text("What the piece said:", { dimColor: true })]),
    ...point.said.map((each) => text(each, { dimColor: true })),
  ]);
}
