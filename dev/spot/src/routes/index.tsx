import { Show } from "solid-js";
import DiffView from "../features/diff/DiffView";
import FileView from "../features/file/FileView";
import { NoFile } from "../features/sheet/Sheet";
import { useMode } from "../state/mode";
import { useCloseFile, usePicked } from "../state/picked";

export default function FilePage() {
  const [picked] = usePicked();
  const [mode] = useMode();
  const closeFile = useCloseFile();
  return (
    <Show when={picked()} keyed fallback={<NoFile />}>
      {(path) => (
        <Show when={mode() === "pr"} fallback={<FileView path={path} onClose={closeFile} />}>
          <DiffView path={path} onClose={closeFile} />
        </Show>
      )}
    </Show>
  );
}
