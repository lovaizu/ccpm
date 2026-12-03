// How the page shows the files of the session's repository: as a tree of folders, with the file
// the page shows marked and its folders open, and where the threads not yet resolved lie: on each
// file their count, and on each folder that holds such a file a mark.
import { createMemo } from "solid-js";
import Tree from "../../elements/Tree";
import { t } from "../../i18n/language";
import { countsByPath } from "../../state/feedback";
import { pathsOfFiles } from "../../state/files";
import { foldersHolding } from "./folders";

/**
 * Shows the repository's files, marking the one at `picked`, and calls `onPick` with the path
 * of a file the user opens. Opening a folder only opens or closes it. Each file with threads not
 * yet resolved shows their count, and each folder that holds such a file a mark, open or folded,
 * each kept up as threads open and are resolved.
 */
export default function FileTree(props: {
  picked: string | undefined;
  onPick: (path: string) => void;
}) {
  const paths = createMemo(() => pathsOfFiles());
  const files = createMemo(() => new Set(paths()));
  const counts = createMemo(() => countsByPath());
  const marked = createMemo(() => foldersHolding(counts().keys()));
  return (
    <Tree
      label={t("files.label")}
      paths={paths()}
      current={props.picked}
      onChoose={(path) => {
        if (files().has(path)) props.onPick(path);
      }}
      counts={counts()}
      marked={marked()}
      countLabel={(count) => t("files.threads", count)}
      markLabel={t("files.holdsThreads")}
    />
  );
}
