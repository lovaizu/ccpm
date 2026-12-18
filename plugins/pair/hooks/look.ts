// How the band draws its lines, and how a point's row of the conversation draws.
import type { RenderElement } from "claude-code";

function textOf(content: string): RenderElement {
  return { type: "Text", props: {}, children: [content] };
}

function column(children: RenderElement[]): RenderElement {
  return { type: "Box", props: { flexDirection: "column" }, children };
}

/** Undefined where there is no line, so that no empty row draws. */
export function drawBand(lines: string[]): RenderElement | undefined {
  return lines.length === 0 ? undefined : column(lines.map((line) => textOf(line)));
}

/** A point's row whole, line by line, where the engine's own drawing of a named row ends in its first line. */
export function drawPoint(text: string): RenderElement {
  return column(text.split("\n").map((line) => textOf(line)));
}
