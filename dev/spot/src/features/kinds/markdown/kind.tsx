import { createMemo, Show } from "solid-js";
import { proseBlocksOf } from "../../../elements/markdownView/proseBlocks";
import { elementsOf } from "../../sheet/element";
import { markdownProse } from "../../prose/fileProse";
import type { Body, DiffPlaces, Kind } from "../../sheet/kind";
import { framesIn } from "../../sheet/textPick";
import { sidesOfDiff } from "../../sheet/patch";
import { createRenderedTranslation } from "../../prose/renderedTranslation";
import { translatesDiff } from "../../prose/translatedSource";
import DiffMarkdown from "./DiffMarkdown";
import FileMarkdown from "./FileMarkdown";
import {
  type DiffElement,
  elementFrom1OnDiff,
  markedOnDiff,
  proseOnDiff,
  renderedDiffOf,
} from "./renderedDiff";

const MARKDOWN_EXTENSION = /\.(?:md|markdown)$/i;

function shownIn(sheet: HTMLElement, element: DiffElement | undefined): HTMLElement | undefined {
  if (element === undefined) return undefined;
  const frames = sheet.querySelectorAll<HTMLElement>(`[data-line="${element.atFrom1}"]`);
  return [...frames].find(
    (frame) => (frame.closest('[data-side="old"]') !== null) === (element.side === "old"),
  );
}

export const markdown: Kind = {
  takes: (path) => MARKDOWN_EXTENSION.test(path),
  file: (handed) => {
    const text = () => handed.lines().join("\n");
    const { translation, parts } = createRenderedTranslation(handed, () =>
      markdownProse(handed.path, proseBlocksOf(text())),
    );
    const rendered: Body = (selected, onPick) => (
      <FileMarkdown
        path={handed.path}
        text={text()}
        selected={selected()}
        onPick={onPick}
        translationOf={translation()?.of}
        file={handed}
      />
    );
    return {
      ...parts,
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
        : handed.translate.file(markdownProse(handed.path, proseOnDiff(handed.diff().diff, both)));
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
            translationOf={translation()?.of}
            file={handed}
          />
        )}
      </Show>
    );
    const onShown = (laid: DiffElement[]): DiffPlaces => ({
      elementOn: (range) => elementFrom1OnDiff(laid, range),
      frameOf: (sheet, element) => shownIn(sheet, laid[element - 1]),
      framesIn: (sheet) => framesIn(sheet, true).filter(({ lines }) => lines.side === "new"),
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
      isTranslating: () => translation()?.isComing() === true || source.isTranslating(),
      look: () => (shown() === undefined ? "written" : "rendered"),
      body: () => (shown() === undefined ? undefined : rendered),
      shown: source.shown,
      places,
    };
  },
};
