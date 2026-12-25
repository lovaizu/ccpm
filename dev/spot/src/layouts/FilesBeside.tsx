// Where the file tree sits beside the page's own part, and how the user hides it and gets it back.
import { createMemo, Errored, Loading, type ParentProps, Show } from "solid-js";
import BelowHeader from "../elements/BelowHeader";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import IconButton from "../elements/IconButton";
import { LeftPane, LeftPaneHidden } from "../elements/Icons";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import FileTree from "../features/tree/FileTree";
import { t } from "../i18n/language";
import { pathsOfFiles } from "../state/files";
import { useMode } from "../state/mode";
import { usePicked } from "../state/picked";
import { keepWidthPx, useFilesHidden, widthPxOf } from "../state/preferences";
import { pullRequest } from "../state/pullRequest";

export default function FilesBeside(props: ParentProps) {
  const [picked, pick] = usePicked();
  const [mode] = useMode();
  const paths = createMemo(() => (mode() === "pr" ? pullRequest().paths : pathsOfFiles()));
  const [isFilesHidden, turnFilesHidden] = useFilesHidden();
  return (
    // No wider or taller than the page, so a long line in a pane, such as of code in an answer,
    // scrolls in that pane in place of widening the page.
    <div class="relative min-h-0 min-w-0">
      {/* Over the panes, in neither of them, so that the button keeps its place and the keyboard's
          focus as the tree's pane hides. As tall as a pane's header, so that it lines up with the
          buttons there. */}
      <div class="absolute top-0 left-1 z-30 flex h-10 items-center border-b border-transparent">
        <IconButton
          label={isFilesHidden() ? t("files.show") : t("files.hide")}
          onClick={turnFilesHidden}
        >
          <Show when={isFilesHidden()} fallback={<LeftPane />}>
            <LeftPaneHidden />
          </Show>
        </IconButton>
      </div>
      <Panes
        widthsPx={{ files: widthPxOf("files") }}
        hidden={{ files: isFilesHidden() }}
        onWidthPx={(_, widthPx) => keepWidthPx("files", widthPx)}
      >
        <Pane id="files" size="16rem" min="10rem" max="50%" hidden={isFilesHidden()}>
          <nav class="h-full" aria-label={t("files.label")}>
            <Errored
              fallback={(error) => (
                <BelowHeader>
                  <Failure error={error} />
                </BelowHeader>
              )}
            >
              <Loading
                fallback={
                  <BelowHeader>
                    <Hint>{t("files.loading")}</Hint>
                  </BelowHeader>
                }
              >
                <FileTree
                  paths={paths()}
                  onDiff={mode() === "pr"}
                  picked={picked()}
                  onPick={pick}
                />
              </Loading>
            </Errored>
          </nav>
        </Pane>
        <PaneBorder label={t("files.resize")} hidden={isFilesHidden()} />
        <Pane class="bg-sheet">
          <main class="h-full">{props.children}</main>
        </Pane>
      </Panes>
    </div>
  );
}
