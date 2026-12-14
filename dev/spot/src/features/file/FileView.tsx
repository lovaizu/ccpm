import { createMemo, createSignal, Show, untrack } from "solid-js";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import { linesOf, useRefreshOnChange } from "../../state/files";
import { keptView } from "../../state/view";
import { kindOf } from "../kinds/registry";
import { elementLineFrom1Of, markedOf } from "../sheet/element";
import type { FileParts } from "../sheet/kind";
import Sheet, { topIn, TranslateToggle, ViewSwitch } from "../sheet/Sheet";
import FileLines from "./FileLines";

export default function FileView(props: { path: string; onClose: () => void }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => linesOf(props.path));
  useRefreshOnChange(lines, () => props.path);
  const [translated, setTranslated] = createSignal(false);
  const keptRendered = () => keptView().rendered !== false;
  const parts = createMemo<FileParts>(() => {
    const path = props.path;
    return untrack(
      () => kindOf(path).file?.({ path, lines, rendered: keptRendered, translated }) ?? {},
    );
  });
  const look = () => parts().look?.() ?? "written";
  const elements = createMemo(() => parts().elements?.());
  const elementOn = (range: LineRange | undefined) =>
    elementLineFrom1Of(range, lines().length, elements());
  return (
    <Sheet
      path={props.path}
      onDiff={false}
      onClose={() => props.onClose()}
      loading={t("file.loading")}
      rendered={look() !== "written"}
      fill={look() === "filled"}
      header={
        <>
          <TranslateToggle
            when={parts().translates?.() === true}
            pressed={translated()}
            onPressed={setTranslated}
          />
          {parts().header?.()}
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
            <FileLines path={props.path} lines={lines()} selected={selected()} onPick={onPick} />
          }
        >
          {(body) => body(selected, onPick)}
        </Show>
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
