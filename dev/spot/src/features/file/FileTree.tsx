// How the page shows the files of the session's repository: as a tree of folders, with the file
// the page shows marked and its folders open.
import { createMemo } from "solid-js";
import Tree from "../../elements/Tree";
import { t } from "../../i18n/language";
import { pathsOfFiles } from "../../state/files";

/**
 * Shows the repository's files, marking the one at `picked`, and calls `onPick` with the path
 * of a file the user opens. Opening a folder only opens or closes it.
 */
export default function FileTree(props: {
  picked: string | undefined;
  onPick: (path: string) => void;
}) {
  const paths = createMemo(() => pathsOfFiles());
  const files = createMemo(() => new Set(paths()));
  return (
    <Tree
      label={t("header.files")}
      paths={paths()}
      current={props.picked}
      onAction={(path) => {
        if (files().has(path)) props.onPick(path);
      }}
    />
  );
}
