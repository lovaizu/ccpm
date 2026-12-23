// What the page does for a Markdown file otherwise than for every file: it renders the file and its
// diff as GitHub does, and translates the rendered prose, and each Source view by its lines.
import { createMemo, Show } from "solid-js";
import { proseBlocksOf } from "../../../elements/translation";
import { translationOfFile } from "../../../state/translations";
import { elementsOf } from "../../sheet/element";
import { markdownProse } from "../../sheet/fileProse";
import type { Body, DiffPlaces, Kind } from "../../sheet/kind";
import { sidesOfDiff } from "../../sheet/patch";
import { translatesDiff, translatesSourceView } from "../../sheet/translatedSource";
import DiffMarkdown from "./DiffMarkdown";
import FileMarkdown from "./FileMarkdown";
import {
  type DiffElement,
  elementFrom1OnDiff,
  markedOnDiff,
  proseOnDiff,
  renderedDiffOf,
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
    const translation = createMemo(() =>
      handed.rendered() && handed.translated()
        ? translationOfFile(markdownProse(handed.path, proseBlocksOf(text())))
        : undefined,
    );
    const rendered: Body = (selected, onPick) => (
      <FileMarkdown
        path={handed.path}
        text={text()}
        selected={selected()}
        onPick={onPick}
        translated={translation()?.of}
      />
    );
    return {
      ...translatesSourceView(handed),
      renders: () => true,
      isTranslating: () => (handed.rendered() ? translation()?.isComing() === true : undefined),
      look: () => (handed.rendered() ? "rendered" : "written"),
      body: () => (handed.rendered() ? rendered : undefined),
      elements: () => (handed.rendered() ? elementsOf(text()) : undefined),
    };
  },
  diff: (handed) => {
    const sides = createMemo(() => (handed.rendered() ? sidesOfDiff(handed.diff()) : undefined));
    const translation = createMemo(() => {
      const both = sides();
      return both === undefined || !handed.translated()
        ? undefined
        : translationOfFile(markdownProse(handed.path, proseOnDiff(handed.diff().diff, both)));
    });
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
            translated={translation()?.of}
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
      isTranslating: () => (shown() === undefined ? undefined : translation()?.isComing() === true),
      look: () => (shown() === undefined ? "written" : "rendered"),
      body: () => (shown() === undefined ? undefined : rendered),
      shown: source.shown,
      places,
    };
  },
};
