// How the page shows a file as it stands, with the threads on its lines beside them, or beside its
// elements where the file's kind lays it out by elements.
import { createMemo } from "solid-js";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import { linesOf, useRefreshOnChange } from "../../state/files";
import { kindOf } from "../kinds/registry";
import { elementLineFrom1Of, markedOf } from "../sheet/element";
import type { FileParts } from "../sheet/kind";
import Sheet, { kindBody, useKindSheet, topIn } from "../sheet/Sheet";
import FileLines from "./FileLines";

export default function FileView(props: { path: string; onClose: () => void }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => linesOf(props.path));
  useRefreshOnChange(lines, () => props.path);
  const { parts, sheet } = useKindSheet<FileParts>(
    () => props.path,
    (path, shared) => kindOf(path).file?.({ path, lines, ...shared }) ?? {},
    (own) => own.header?.(),
  );
  const elements = createMemo(() => parts().elements?.());
  const elementOn = (range: LineRange | undefined) =>
    elementLineFrom1Of(range, lines().length, elements());
  return (
    <Sheet
      path={props.path}
      onDiff={false}
      onClose={() => props.onClose()}
      loading={t("file.loading")}
      rendered={sheet.rendered}
      fill={sheet.fill}
      header={sheet.header}
      body={kindBody(parts, (selected, onPick) => (
        <FileLines
          path={props.path}
          lines={parts().shown?.() ?? lines()}
          selected={selected()}
          onPick={onPick}
        />
      ))}
      sourceLines={lines()}
      elementOn={elementOn}
      topPxOf={(sheet, element) => {
        // Read, so that the lane measures each place again once the file's lines change.
        lines();
        const line = sheet.querySelector<HTMLElement>(`[data-line="${element}"]`);
        return line === null ? 0 : topIn(sheet, element, line);
      }}
      selectedOf={(open, thread) =>
        open?.kind === "form" ? open.range : markedOf(thread?.lines, elementOn(thread?.lines))
      }
    />
  );
}
