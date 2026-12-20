// How a point's row of the conversation draws.
import type { RenderElement } from "claude-code";

function textOf(content: string): RenderElement {
  return { type: "Text", props: {}, children: [content] };
}

function column(children: RenderElement[]): RenderElement {
  return { type: "Box", props: { flexDirection: "column" }, children };
}

/** A point's row whole, line by line, where the engine's own drawing of a named row ends in its first line. */
export function drawPoint(text: string): RenderElement {
  return column(text.split("\n").map((line) => textOf(line)));
}

/** A row that draws nothing, where the user's conversation holds no trace of pair's own tool call. */
export function drawNothing(): RenderElement {
  return column([]);
}
