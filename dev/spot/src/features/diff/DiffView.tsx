// How the page shows a file's diff with the pull request's base, with the threads on its lines
// beside its rows, or beside the places where the file's kind lays the diff out otherwise.
import { type Accessor, createMemo, createSignal, untrack } from "solid-js";
import type { Diff } from "../../../../../plugins/spot/contract/reads";
import { useWords } from "../../i18n/words";
import type { Feedback } from "../feedback/feedback";
import { kindOf } from "../kinds/registry";
import type { DiffParts, DiffPlaces } from "../sheet/kind";
import type { OpenFile } from "../sheet/open";
import { newLinesOf } from "../sheet/patch";
import Sheet, { kindBody, type Places, useKindSheet, topIn } from "../sheet/Sheet";
import DiffLines from "./DiffLines";
import { rowFrom1Of, rowsOf, type Row } from "./rows";

export default function DiffView(props: {
  file: OpenFile;
  feedback: Feedback;
  diff: Accessor<Diff>;
}) {
  const t = useWords();
  const diff = () => props.diff();
  const file = untrack(() => props.file);
  const { parts, sheet } = useKindSheet<DiffParts>(
    file,
    () => kindOf(props.file.path).diff?.({ ...props.file, diff }) ?? {},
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
  const diffPlaces = () => parts().places?.() ?? onRows;
  const places = (): Places => {
    const lines = newLinesOf(diff());
    const shownAs = diffPlaces();
    return {
      lines,
      rendered: sheet.rendered,
      elementOn: (range) => shownAs.elementOn(range),
    };
  };
  return (
    <Sheet
      file={props.file}
      feedback={props.feedback}
      onDiff
      loading={t("diff.loading")}
      fill={sheet.fill}
      header={sheet.header}
      body={kindBody(parts, (selected, onPick) => (
        <DiffLines
          path={props.file.path}
          diff={parts().shown?.() ?? diff()}
          scheme={props.file.scheme()}
          onCopy={props.file.onCopy}
          selected={selected()}
          onPick={onPick}
          onSelect={onPick}
          onRows={(find) => {
            rowAt = find;
            setShown((count) => count + 1);
          }}
        />
      ))}
      places={places}
      topPxOf={(sheet, element) => {
        const line = diffPlaces().frameOf(sheet, element);
        if (line !== undefined) return topIn(sheet, element, line);
        // The threads on the whole file, and on each line that the diff folds until it expands, lie
        // beside the file's header.
        const header = sheet.querySelector<HTMLElement>('[data-line="0"]');
        return header === null ? 0 : topIn(sheet, 0, header);
      }}
      selectedOf={(open, thread) =>
        open?.kind === "form" ? open.range : diffPlaces().selectedOf(thread?.lines)
      }
    />
  );
}
