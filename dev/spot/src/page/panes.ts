import { type Accessor, createSignal, untrack } from "solid-js";
import type { Preferences, PreferencesChange } from "../../../../plugins/spot/contract/preferences";

type Pane = { widthPx: Accessor<number | undefined>; onWidthPx(px: number): void };

export type PaneChoices = {
  files: Pane;
  lane: Pane;
  filesHidden: Accessor<boolean>;
  turnFilesHidden(): void;
  resend(): void;
};

export function makePaneChoices(
  kept: Preferences,
  send: (change: PreferencesChange) => void,
): PaneChoices {
  const paneOf = (name: "files" | "lane") => {
    const [widthPx, setWidthPx] = createSignal(kept[name]);
    return {
      widthPx,
      onWidthPx(px: number) {
        setWidthPx(px);
        send({ [name]: px });
      },
    };
  };
  const files = paneOf("files");
  const lane = paneOf("lane");
  const [filesHidden, setFilesHidden] = createSignal(kept.filesHidden === true);
  return {
    files,
    lane,
    filesHidden,
    turnFilesHidden() {
      const next = !untrack(filesHidden);
      setFilesHidden(next);
      send({ filesHidden: next });
    },
    resend() {
      const [filesPx, lanePx] = untrack(() => [files.widthPx(), lane.widthPx()]);
      send({
        ...(filesPx !== undefined && { files: filesPx }),
        ...(lanePx !== undefined && { lane: lanePx }),
        filesHidden: untrack(filesHidden),
      });
    },
  };
}
