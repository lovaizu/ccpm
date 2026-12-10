// How the page shows a text file that isn't code by its paragraphs, as a document on a sheet of its
// own, its prose in the page's language, each paragraph an element that the user picks for a comment
// on the source lines it comes from.
import { createMemo, For, Show } from "solid-js";
import Hint from "../../elements/Hint";
import Pickable from "../../elements/Pickable";
import { classOf } from "../../elements/prose";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import { translatorOf } from "../../state/translations";
import { MarkdownSheet } from "./FileMarkdown";
import { blocksOf } from "./textBlocks";

/**
 * Shows `lines`, the text file at `path`, by its paragraphs on a sheet of its own: each paragraph,
 * as blocksOf() of textBlocks.ts gives it, its line breaks kept, in the page's language once Haiku
 * has translated it, where the file's prose is written in the other language, as translatorOf() of
 * state/translations.ts says. Each paragraph is an element that a press picks, calling `onPick`
 * with the source lines it comes from, marked where `selected` holds its lines, and carrying
 * `data-line` with its first line, so that what lies beside the file finds where it is.
 */
export default function FileText(props: {
  path: string;
  lines: string[];
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}) {
  const blocks = createMemo(() => blocksOf(props.lines));
  const translator = createMemo(() =>
    translatorOf(
      blocks().map((block) => block.text),
      "text",
    ),
  );
  const isSelected = (range: { start: number; end: number }) =>
    props.selected !== undefined &&
    range.start <= props.selected.end &&
    range.end >= props.selected.start;
  return (
    <Show when={blocks().length > 0} fallback={<Hint>{t("file.empty")}</Hint>}>
      <MarkdownSheet path={props.path}>
        <div class={classOf("root", "document")}>
          <For each={blocks()}>
            {(block) => (
              <Pickable
                kind="block"
                lines={block.lines}
                selected={isSelected(block.lines)}
                onPick={() => props.onPick(block.lines)}
              >
                <p class={[classOf("p", "document"), "whitespace-pre-wrap"]}>
                  {translator()?.(block.text) ?? block.text}
                </p>
              </Pickable>
            )}
          </For>
        </div>
      </MarkdownSheet>
    </Show>
  );
}
