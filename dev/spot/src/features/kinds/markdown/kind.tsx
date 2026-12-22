// What the page does for a Markdown file otherwise than for every file: it renders the file and its
// diff as GitHub does, and translates the rendered prose, and each Source view by its lines.
import { createMemo, Show } from "solid-js";
import { elementsOf } from "../../sheet/element";
import type { Body, DiffPlaces, Kind } from "../../sheet/kind";
import { sidesOfDiff } from "../../sheet/patch";
import { shownTranslated, translatesDiff } from "../../sheet/translatedSource";
import DiffMarkdown from "./DiffMarkdown";
import FileMarkdown from "./FileMarkdown";
import { type DiffElement, elementFrom1OnDiff, markedOnDiff, renderedDiffOf } from "./renderedDiff";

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
      renders: () => true,
      translates: () => true,
      look: () => (handed.rendered() ? "rendered" : "written"),
      body: () => (handed.rendered() ? rendered : undefined),
      shown: shownTranslated(handed.lines, () => handed.translated() && !handed.rendered()),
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
    const onShown = (laid: DiffElement[]): DiffPlaces => ({
      elementOn: (range) => elementFrom1OnDiff(laid, range),
      frameOf: (sheet, element) => shownIn(sheet, laid[element - 1]),
      selectedOf: (lines) => markedOnDiff(laid, lines),
    });
    const places = createMemo(() => {
      const laid = shown()?.elements;
      return laid === undefined ? undefined : onShown(laid);
    });
    const source = translatesDiff({
      ...handed,
      translated: () => handed.translated() && shown() === undefined,
    });
    return {
      renders: () => true,
      translates: source.translates,
      look: () => (shown() === undefined ? "written" : "rendered"),
      body: () => (shown() === undefined ? undefined : rendered),
      shown: source.shown,
      places,
    };
  },
};
