// The page of a file: the file that the address names, or none, as FileView shows it, as its
// pull request's diff in PR mode.
import FileView from "../features/file/FileView";
import { useMode } from "../state/mode";
import { useCloseFile, usePicked } from "../state/picked";

export default function FilePage() {
  const [picked] = usePicked();
  const [mode] = useMode();
  const closeFile = useCloseFile();
  return <FileView path={picked()} onDiff={mode() === "pr"} onClose={closeFile} />;
}
