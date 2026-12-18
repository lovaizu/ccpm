// How the band draws its lines.
import type { RenderElement } from "claude-code";

function text(content: string): RenderElement {
  return { type: "Text", props: {}, children: [content] };
}

function column(children: RenderElement[]): RenderElement {
  return { type: "Box", props: { flexDirection: "column" }, children };
}

/** Undefined where there is no line, so that no empty row draws. */
export function drawBand(lines: string[]): RenderElement | undefined {
  return lines.length === 0 ? undefined : column(lines.map((line) => text(line)));
}
