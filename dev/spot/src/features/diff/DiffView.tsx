import { createMemo, createSignal, Show, untrack } from "solid-js";
import { t } from "../../i18n/language";
import { useRefreshOnChange } from "../../state/files";
import { diffOf, pullRequest } from "../../state/pullRequest";
import { keptView } from "../../state/view";
import { kindOf } from "../kinds/registry";
import type { DiffParts } from "../sheet/kind";
import Sheet, { topIn, TranslateToggle, ViewSwitch } from "../sheet/Sheet";
import DiffLines from "./DiffLines";
import { rowFrom1Of, rowsOf, type Row } from "./rows";

export default function DiffView(props: { path: string; onClose: () => void }) {
  const [translated, setTranslated] = createSignal(false);
  const base = createMemo(() => pullRequest().base);
  const diff = createMemo(() => diffOf(base(), props.path));
  useRefreshOnChange(diff, () => props.path);
  const keptRendered = () => keptView().rendered !== false;
  const parts = createMemo<DiffParts>(() => {
    const path = props.path;
    return untrack(
      () => kindOf(path).diff?.({ path, diff, rendered: keptRendered, translated }) ?? {},
    );
  });
  const look = () => parts().look?.() ?? "written";
  const places = () => parts().places?.();
  const rows = createMemo(() => rowsOf(diff().diff, diff().sides?.new));
  let rowAt = (_row: Row): HTMLElement | undefined => undefined;
  const [shown, setShown] = createSignal(0);
  const frameOf = (sheet: HTMLElement, element: number): HTMLElement | undefined => {
    const kindPlaces = places();
    if (kindPlaces !== undefined) return kindPlaces.frameOf(sheet, element);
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
      rendered={look() !== "written"}
      fill={look() === "filled"}
      header={
        <>
          <TranslateToggle
            when={parts().translates?.() === true}
            pressed={translated()}
            onPressed={setTranslated}
          />
          <ViewSwitch
            when={parts().renders === true}
            rendered={parts().renders === true && keptRendered()}
          />
        </>
      }
      body={(selected, onPick) => (
        <Show
          when={parts().body?.()}
          keyed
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
          {(body) => body(selected, onPick)}
        </Show>
      )}
      elementOn={(range) => places()?.elementOn(range) ?? rowFrom1Of(rows(), range)}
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
        const kindPlaces = places();
        return kindPlaces === undefined ? thread?.lines : kindPlaces.selectedOf(thread?.lines);
      }}
    />
  );
}
