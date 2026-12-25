// How the page shows a file's diff with the pull request's base, with the threads on its lines
// beside its rows, or beside the places where the file's kind lays the diff out otherwise.
import { createMemo, createSignal } from "solid-js";
import { t } from "../../i18n/language";
import { useRefreshOnChange } from "../../state/files";
import { diffOf, pullRequest } from "../../state/pullRequest";
import { kindOf } from "../kinds/registry";
import type { DiffParts, DiffPlaces } from "../sheet/kind";
import { newLinesOf } from "../sheet/patch";
import Sheet, { kindBody, useKindSheet, topIn } from "../sheet/Sheet";
import DiffLines from "./DiffLines";
import { rowFrom1Of, rowsOf, type Row } from "./rows";

export default function DiffView(props: { path: string; onClose: () => void }) {
  const base = createMemo(() => pullRequest().base);
  const diff = createMemo(() => diffOf(base(), props.path));
  useRefreshOnChange(diff, () => props.path);
  const { parts, sheet } = useKindSheet<DiffParts>(
    () => props.path,
    (path, shared) => kindOf(path).diff?.({ path, diff, ...shared }) ?? {},
  );
  const rows = createMemo(() => rowsOf(diff().diff, diff().sides?.new));
  let rowAt = (_row: Row): HTMLElement | undefined => undefined;
  const [shown, setShown] = createSignal(0);
  const onRows: DiffPlaces = {
    elementOn: (range) => rowFrom1Of(rows(), range),
    frameOf: (_sheet, element) => {
      // Read, so that the lane measures each place again once the diff shows its rows anew.
      shown();
      const row = rows()[element - 1];
      return row === undefined ? undefined : rowAt(row);
    },
    selectedOf: (lines) => lines,
  };
  const places = () => parts().places?.() ?? onRows;
  return (
    <Sheet
      path={props.path}
      onDiff
      onClose={() => props.onClose()}
      loading={t("diff.loading")}
      rendered={sheet.rendered}
      fill={sheet.fill}
      header={sheet.header}
      body={kindBody(parts, (selected, onPick) => (
        <DiffLines
          path={props.path}
          diff={parts().shown?.() ?? diff()}
          selected={selected()}
          onPick={onPick}
          onSelect={onPick}
          onRows={(find) => {
            rowAt = find;
            setShown((count) => count + 1);
          }}
        />
      ))}
      sourceLines={newLinesOf(diff())}
      elementOn={(range) => places().elementOn(range)}
      topPxOf={(sheet, element) => {
        const line = places().frameOf(sheet, element);
        if (line !== undefined) return topIn(sheet, element, line);
        // The threads on the whole file, and on each line that the diff folds until it expands, lie
        // beside the file's header.
        const header = sheet.querySelector<HTMLElement>('[data-line="0"]');
        return header === null ? 0 : topIn(sheet, 0, header);
      }}
      selectedOf={(open, thread) =>
        open?.kind === "form" ? open.range : places().selectedOf(thread?.lines)
      }
    />
  );
}
