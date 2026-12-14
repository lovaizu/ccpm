// TODO(rn@ccpm): DiffView asks the file's kind of features/kinds/registry.ts once for its diff
// parts, and does for each part that the kind leaves out what it does for every file.
import { createMemo, createSignal, Show } from "solid-js";
import { t } from "../../i18n/language";
import { useRefreshOnChange } from "../../state/files";
import { diffOf, pullRequest } from "../../state/pullRequest";
import { keptView } from "../../state/view";
import { kindOf } from "../sheet/kinds";
import Sheet, { topIn, TranslateToggle, ViewSwitch } from "../sheet/Sheet";
import DiffLines from "./DiffLines";
import DiffMarkdown from "./DiffMarkdown";
import {
  type DiffElement,
  elementFrom1OnDiff,
  markedOnDiff,
  renderedDiffOf,
  sidesOfDiff,
} from "./renderedDiff";
import { rowFrom1Of, rowsOf, type Row } from "./rows";

function isRenderedAt(path: string): boolean {
  return kindOf(path) === "markdown" && keptView().rendered !== false;
}

function shownIn(sheet: HTMLElement, element: DiffElement | undefined): HTMLElement | undefined {
  if (element === undefined) return undefined;
  const frames = sheet.querySelectorAll<HTMLElement>(`[data-line="${element.atFrom1}"]`);
  return [...frames].find(
    (frame) => (frame.closest('[data-side="old"]') !== null) === (element.side === "old"),
  );
}

export default function DiffView(props: { path: string; onClose: () => void }) {
  const [translated, setTranslated] = createSignal(false);
  const base = createMemo(() => pullRequest().base);
  const diff = createMemo(() => diffOf(base(), props.path));
  useRefreshOnChange(diff, () => props.path);
  const sides = createMemo(() => (isRenderedAt(props.path) ? sidesOfDiff(diff()) : undefined));
  const rendered = createMemo(() => {
    const both = sides();
    return both === undefined ? undefined : renderedDiffOf(diff().diff, both, !translated());
  });
  const elements = () => rendered()?.elements;
  const rows = createMemo(() => rowsOf(diff().diff, diff().sides?.new));
  let rowAt = (_row: Row): HTMLElement | undefined => undefined;
  const [shown, setShown] = createSignal(0);
  const frameOf = (sheet: HTMLElement, element: number): HTMLElement | undefined => {
    const laid = elements();
    if (laid !== undefined) return shownIn(sheet, laid[element - 1]);
    // Read, so that the lane measures each place again once the diff shows its rows anew.
    shown();
    const row = rows()[element - 1];
    return row === undefined ? undefined : rowAt(row);
  };
  return (
    <Sheet
      path={props.path}
      onDiff
      onClose={() => props.onClose()}
      loading={t("diff.loading")}
      rendered={rendered() !== undefined}
      header={
        <>
          <TranslateToggle
            when={rendered() !== undefined}
            pressed={translated()}
            onPressed={setTranslated}
          />
          <ViewSwitch
            when={kindOf(props.path) === "markdown"}
            rendered={isRenderedAt(props.path)}
          />
        </>
      }
      body={(selected, onPick) => (
        <Show
          when={rendered()}
          fallback={
            <DiffLines
              path={props.path}
              diff={diff()}
              selected={selected()}
              onPick={onPick}
              onSelect={onPick}
              onRows={(find) => {
                rowAt = find;
                setShown((count) => count + 1);
              }}
            />
          }
        >
          {(shownDiff) => (
            <DiffMarkdown
              path={props.path}
              text={sides()?.new ?? ""}
              shown={shownDiff()}
              selected={selected()}
              onPick={onPick}
              translated={translated()}
            />
          )}
        </Show>
      )}
      elementOn={(range) => {
        const laid = elements();
        return laid === undefined ? rowFrom1Of(rows(), range) : elementFrom1OnDiff(laid, range);
      }}
      topPxOf={(sheet, element) => {
        const line = frameOf(sheet, element);
        if (line !== undefined) return topIn(sheet, element, line);
        // The threads on the whole file, and on each line that the diff folds until it expands, lie
        // beside the file's header.
        const header = sheet.querySelector<HTMLElement>('[data-line="0"]');
        return header === null ? 0 : topIn(sheet, 0, header);
      }}
      selectedOf={(open, thread) => {
        if (open?.kind === "form") return open.range;
        const laid = elements();
        return laid === undefined ? thread?.lines : markedOnDiff(laid, thread?.lines);
      }}
    />
  );
}
