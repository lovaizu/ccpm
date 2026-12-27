// How the file list and its button lie beside the open file.
import type { JSX } from "@solidjs/web";
import { Errored, Loading, type ParentProps, Show } from "solid-js";
import BelowHeader from "../elements/BelowHeader";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import IconButton from "../elements/IconButton";
import { LeftPane, LeftPaneHidden } from "../elements/Icons";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import { useWords } from "../i18n/words";

export default function FilesBeside(
  props: ParentProps<{
    tree: JSX.Element;
    /** Which files the tree lists, as another list shows that it's loading in place of the last. */
    listOf: string;
    widthPx: number | undefined;
    onWidthPx: (px: number) => void;
    isHidden: boolean;
    onTurnHidden: () => void;
  }>,
) {
  const t = useWords();
  return (
    // No wider or taller than the page, so a long line in a pane, such as of code in an answer,
    // scrolls in that pane in place of widening the page.
    <div class="relative min-h-0 min-w-0">
      {/* Over the panes, in neither of them, so that the button keeps its place and the keyboard's
          focus as the tree's pane hides. As tall as a pane's header, so that it lines up with the
          buttons there. */}
      <div class="absolute top-0 left-1 z-30 flex h-10 items-center border-b border-transparent">
        <IconButton
          label={props.isHidden ? t("files.show") : t("files.hide")}
          onClick={() => props.onTurnHidden()}
        >
          <Show when={props.isHidden} fallback={<LeftPane />}>
            <LeftPaneHidden />
          </Show>
        </IconButton>
      </div>
      <Panes
        widthsPx={{ files: props.widthPx }}
        hidden={{ files: props.isHidden }}
        onWidthPx={(_, widthPx) => props.onWidthPx(widthPx)}
      >
        <Pane id="files" size="16rem" min="10rem" max="50%" hidden={props.isHidden}>
          <nav class="h-full" aria-label={t("files.label")}>
            <Errored
              fallback={(error) => (
                <BelowHeader>
                  <Failure error={error} />
                </BelowHeader>
              )}
            >
              <Loading
                on={props.listOf}
                fallback={
                  <BelowHeader>
                    <Hint>{t("files.loading")}</Hint>
                  </BelowHeader>
                }
              >
                {props.tree}
              </Loading>
            </Errored>
          </nav>
        </Pane>
        <PaneBorder label={t("files.resize")} hidden={props.isHidden} />
        <Pane class="bg-sheet">
          <main class="h-full">{props.children}</main>
        </Pane>
      </Panes>
    </div>
  );
}
