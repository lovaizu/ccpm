// TODO(rn@ccpm): FileView asks the file's kind of features/kinds/registry.ts once for its file
// parts, and does for each part that the kind leaves out what it does for every file.
import { toast } from "@ui-sdk/solid/toast";
import { createMemo, createSignal, Match, onSettled, Show, Switch } from "solid-js";
import Toggle from "../../elements/Toggle";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import { linesOf, useRefreshOnChange } from "../../state/files";
import { keptView } from "../../state/view";
import { elementLineFrom1Of, elementsOf, markedOf, textElementsOf } from "../sheet/element";
import { kindOf } from "../sheet/kinds";
import Sheet, { topIn, TranslateToggle, ViewSwitch } from "../sheet/Sheet";
import { partOf, spanOf, type Part } from "./htmlLines";
import FileLines from "./FileLines";
import FileHtml from "./FileHtml";
import FileMarkdown from "./FileMarkdown";
import FileText from "./FileText";

export default function FileView(props: { path: string; onClose: () => void }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => linesOf(props.path));
  useRefreshOnChange(lines, () => props.path);
  const kind = () => kindOf(props.path);
  const isHtml = () => kind() === "html";
  const canRender = () => kind() === "markdown" || isHtml();
  const isRendered = () => canRender() && keptView().rendered !== false;
  const [translated, setTranslated] = createSignal(false);
  // A text file shows its lines as written, and by its paragraphs only while translated, as only a
  // paragraph goes to Haiku whole.
  const isParagraphs = () => kind() === "text" && translated();
  const [pointing, setPointing] = createSignal(false);
  // Esc turns Point off where focus lies on the page, as the picker in the frame does where it lies
  // there.
  const stopOnEsc = (event: KeyboardEvent) => {
    if (event.key === "Escape") setPointing(false);
  };
  onSettled(() => {
    document.addEventListener("keydown", stopOnEsc);
    return () => document.removeEventListener("keydown", stopOnEsc);
  });
  // An HTML file has no elements, as its threads lie beside its header.
  const elements = createMemo(() => {
    if (isParagraphs()) return textElementsOf(lines());
    if (!isRendered()) return undefined;
    return isHtml() ? [] : elementsOf(lines().join("\n"));
  });
  const elementOn = (range: LineRange | undefined) =>
    elementLineFrom1Of(range, lines().length, elements());
  const openFormOnPart = (onPick: (range: LineRange) => void, part: Part, text?: string) => {
    if (part.kind === "lines") onPick({ ...part.range, ...(text !== undefined && { text }) });
    else if (part.kind === "changed") toast.info(t("file.pickedChanged"));
    else toast.info(t("file.pickedOutside"));
  };
  return (
    <Sheet
      path={props.path}
      onDiff={false}
      onClose={() => props.onClose()}
      loading={t("file.loading")}
      rendered={isRendered() || isParagraphs()}
      fill={isRendered() && isHtml()}
      header={
        <>
          <TranslateToggle
            when={kind() === "text" || (kind() === "markdown" && isRendered())}
            pressed={translated()}
            onPressed={setTranslated}
          />
          <Show when={isRendered() && isHtml()}>
            <Toggle pressed={pointing()} onPressed={setPointing}>
              {t("file.point")}
            </Toggle>
          </Show>
          <ViewSwitch
            when={canRender()}
            rendered={isRendered()}
            onChoose={() => setPointing(false)}
          />
        </>
      }
      body={(selected, onPick) => (
        <Switch
          fallback={
            <FileLines path={props.path} lines={lines()} selected={selected()} onPick={onPick} />
          }
        >
          <Match when={isRendered() && isHtml()}>
            <FileHtml
              path={props.path}
              pointing={pointing()}
              onPick={(marks, shown) => openFormOnPart(onPick, partOf(lines(), shown, marks))}
              onSelect={(selected) =>
                openFormOnPart(
                  onPick,
                  spanOf(lines(), selected.shown, selected.first, selected.last),
                  selected.text,
                )
              }
              onStop={() => setPointing(false)}
            />
          </Match>
          <Match when={isParagraphs()}>
            <FileText path={props.path} lines={lines()} selected={selected()} onPick={onPick} />
          </Match>
          <Match when={isRendered()}>
            <FileMarkdown
              path={props.path}
              text={lines().join("\n")}
              selected={selected()}
              onPick={onPick}
              translated={translated()}
            />
          </Match>
        </Switch>
      )}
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
