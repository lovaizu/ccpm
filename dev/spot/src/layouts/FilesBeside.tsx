import type { JSX } from "@solidjs/web";
import { Errored, Loading, type ParentProps, Show } from "solid-js";
import BelowHeader from "../elements/panes/BelowHeader";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import IconButton from "../elements/IconButton";
import { LeftPane, LeftPaneHidden } from "../elements/Icons";
import { Pane, PaneBorder, Panes } from "../elements/panes/Panes";
import { useWords } from "../i18n/words";

export default function FilesBeside(
  props: ParentProps<{
    tree: JSX.Element;
    listOf: string;
    widthPx: number | undefined;
    onWidthPx: (px: number) => void;
    isHidden: boolean;
    onTurnHidden: () => void;
  }>,
) {
  const t = useWords();
  return (
    <div class="relative min-h-0 min-w-0">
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
