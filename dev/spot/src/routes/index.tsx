// The page of a file: the file that the address names, or none, as FileView shows it.
import FileView from "../features/file/FileView";
import { useCloseFile, usePicked } from "../state/picked";

export default function FilePage() {
  const [picked] = usePicked();
  const closeFile = useCloseFile();
  return <FileView path={picked()} onClose={closeFile} />;
}
