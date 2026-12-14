// What the page does for a Markdown file otherwise than for every file: it renders the file and its
// diff as GitHub does, and translates the rendered prose.
import { createMemo, Show } from "solid-js";
import type { LineRange } from "../../../state/feedback";
import { elementsOf } from "../../sheet/element";
import type { Body, Kind } from "../../sheet/kind";
import DiffMarkdown from "./DiffMarkdown";
import FileMarkdown from "./FileMarkdown";
import {
  type DiffElement,
  elementFrom1OnDiff,
  markedOnDiff,
  renderedDiffOf,
  sidesOfDiff,
} from "./renderedDiff";

// GitHub renders a file of these extensions as Markdown.
const MARKDOWN = /\.(?:md|markdown)$/i;

function shownIn(sheet: HTMLElement, element: DiffElement | undefined): HTMLElement | undefined {
  if (element === undefined) return undefined;
  const frames = sheet.querySelectorAll<HTMLElement>(`[data-line="${element.atFrom1}"]`);
  return [...frames].find(
    (frame) => (frame.closest('[data-side="old"]') !== null) === (element.side === "old"),
  );
}

export const markdown: Kind = {
  takes: (path) => MARKDOWN.test(path),
  file: (handed) => {
    const text = () => handed.lines().join("\n");
    const rendered: Body = (selected, onPick) => (
      <FileMarkdown
        path={handed.path}
        text={text()}
        selected={selected()}
        onPick={onPick}
        translated={handed.translated()}
      />
    );
    return {
      renders: true,
      translates: handed.rendered,
      look: () => (handed.rendered() ? "rendered" : "written"),
      body: () => (handed.rendered() ? rendered : undefined),
      elements: () => (handed.rendered() ? elementsOf(text()) : undefined),
    };
  },
  diff: (handed) => {
    const sides = createMemo(() => (handed.rendered() ? sidesOfDiff(handed.diff()) : undefined));
    const shown = createMemo(() => {
      const both = sides();
      return both === undefined
        ? undefined
        : renderedDiffOf(handed.diff().diff, both, !handed.translated());
    });
    const rendered: Body = (selected, onPick) => (
      <Show when={shown()}>
        {(shownDiff) => (
          <DiffMarkdown
            path={handed.path}
            text={sides()?.new ?? ""}
            shown={shownDiff()}
            selected={selected()}
            onPick={onPick}
            translated={handed.translated()}
          />
        )}
      </Show>
    );
    const places = createMemo(() => {
      const laid = shown()?.elements;
      if (laid === undefined) return undefined;
      return {
        elementOn: (range: LineRange | undefined) => elementFrom1OnDiff(laid, range),
        frameOf: (sheet: HTMLElement, element: number) => shownIn(sheet, laid[element - 1]),
        selectedOf: (lines: LineRange | undefined) => markedOnDiff(laid, lines),
      };
    });
    return {
      renders: true,
      translates: () => shown() !== undefined,
      look: () => (shown() === undefined ? "written" : "rendered"),
      body: () => (shown() === undefined ? undefined : rendered),
      places,
    };
  },
};
