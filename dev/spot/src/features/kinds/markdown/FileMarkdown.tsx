// How the page shows a Markdown file rendered, as a document on a sheet of its own, each element
// picked for a comment on its source lines.
import { Show } from "solid-js";
import Hint from "../../../elements/Hint";
import type { TranslationOf } from "../../../elements/Markdown";
import { t } from "../../../i18n/language";
import type { LineRange } from "../../../state/feedback";
import { MarkdownSheet, PickedMarkdown } from "../../sheet/PickedMarkdown";

export default function FileMarkdown(props: {
  path: string;
  text: string;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
  translationOf: TranslationOf | undefined;
}) {
  return (
    <Show when={props.text.trim() !== ""} fallback={<Hint>{t("file.empty")}</Hint>}>
      <MarkdownSheet path={props.path}>
        <PickedMarkdown
          path={props.path}
          text={props.text}
          selected={props.selected}
          onPick={props.onPick}
          translationOf={props.translationOf}
        />
      </MarkdownSheet>
    </Show>
  );
}
