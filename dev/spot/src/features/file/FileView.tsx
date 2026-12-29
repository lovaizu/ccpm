import { type Accessor, createMemo, untrack } from "solid-js";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import { useWords } from "../../i18n/words";
import type { Feedback } from "../feedback/feedback";
import { kindOf } from "../kinds/registry";
import { elementLineFrom1Of, markedOf } from "../sheet/element";
import type { FileHanded, FileParts } from "../sheet/kind";
import type { OpenFile } from "../sheet/open";
import Sheet, { kindBody, type Places, useKindSheet, topIn } from "../sheet/Sheet";
import { framesIn } from "../sheet/textPick";
import FileLines from "./FileLines";

export default function FileView(props: {
  file: OpenFile;
  feedback: Feedback;
  lines: Accessor<string[]>;
  htmlAddress: FileHanded["htmlAddress"];
  hearChanges: FileHanded["hearChanges"];
}) {
  const t = useWords();
  const lines = () => props.lines();
  const file = untrack(() => props.file);
  const { parts, sheet } = useKindSheet<FileParts>(
    file,
    () =>
      kindOf(props.file.path).file?.({
        ...props.file,
        lines,
        htmlAddress: props.htmlAddress,
        hearChanges: props.hearChanges,
      }) ?? {},
    (own) => own.header?.(),
  );
  const elements = createMemo(() => parts().elements?.());
  const frameOf = (sheet: HTMLElement, element: number) =>
    sheet.querySelector<HTMLElement>(`[data-line="${element}"]`) ?? undefined;
  const places = (): Places => {
    const staticLines = lines();
    const staticElements = elements();
    return {
      lines: staticLines,
      rendered: sheet.rendered,
      elementOn: (range: LineRange | undefined) =>
        elementLineFrom1Of(range, staticLines.length, staticElements),
      frameOf,
      framesIn: (sheet) => framesIn(sheet, false),
    };
  };
  return (
    <Sheet
      file={props.file}
      feedback={props.feedback}
      onDiff={false}
      loading={t("file.loading")}
      fill={sheet.fill}
      header={sheet.header}
      body={kindBody(parts, (selected, onPick) => (
        <FileLines
          path={props.file.path}
          lines={parts().shown?.() ?? lines()}
          selected={selected()}
          onPick={onPick}
        />
      ))}
      places={places}
      topPxOf={(sheet, element) => {
        const line = frameOf(sheet, element);
        return line === undefined ? 0 : topIn(sheet, element, line);
      }}
      selectedOf={(open, thread, elementOn) =>
        open?.kind === "form" ? open.range : markedOf(thread?.lines, elementOn(thread?.lines))
      }
    />
  );
}
