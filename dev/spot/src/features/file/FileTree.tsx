// How the page shows the files of the session's repository, or those that its pull request changes:
// as a tree of folders, with the file
// the page shows marked and its folders open, and where the threads not yet resolved lie: on each
// file their count, and on each folder that holds such a file a mark; and where an answer of Claude
// Code's waits that the user hasn't seen, on its file and on each folder that holds it, so that the
// user notices it with the file closed and its folder folded, and follows it to the file.
import { createMemo, Show } from "solid-js";
import Hint from "../../elements/Hint";
import Tree from "../../elements/Tree";
import { t } from "../../i18n/language";
import { countsByPath, pathsWithUnseenAnswer } from "../../state/feedback";
import { foldersHolding } from "./folders";

/**
 * Shows the files at `paths`, from the repository's top, marking the one at `picked`, and calls
 * `onPick` with the path of a file the user opens. Opening a folder only opens or closes it. Each
 * file with threads not yet resolved shows their count, and each folder that holds such a file a
 * mark, open or folded, of the threads on the pull request's diff where `onDiff` is true, else of
 * those on the files as they stand. Each file with an answer that the user hasn't seen, and each
 * folder that holds it, shows the new answer's mark too. Each is kept up as threads open, answers
 * come, the user sees them, and threads are resolved. Where `onDiff` is true and `paths` is empty,
 * it says that the pull request changes no file yet.
 */
export default function FileTree(props: {
  paths: string[];
  onDiff: boolean;
  picked: string | undefined;
  onPick: (path: string) => void;
}) {
  const files = createMemo(() => new Set(props.paths));
  const counts = createMemo(() => countsByPath(props.onDiff));
  const marked = createMemo(() => foldersHolding(counts().keys()));
  const fresh = createMemo(() => {
    const files = pathsWithUnseenAnswer(props.onDiff);
    return new Set([...files, ...foldersHolding(files)]);
  });
  return (
    <Show
      when={!props.onDiff || props.paths.length > 0}
      fallback={<Hint>{t("files.noChanges")}</Hint>}
    >
      <Tree
        label={t("files.label")}
        paths={props.paths}
        current={props.picked}
        onChoose={(path) => {
          if (files().has(path)) props.onPick(path);
        }}
        counts={counts()}
        marked={marked()}
        countLabel={(count) => t("files.threads", count)}
        markLabel={t("files.holdsThreads")}
        fresh={fresh()}
        freshLabel={t("files.newAnswer")}
        holdsFreshLabel={t("files.holdsNewAnswer")}
      />
    </Show>
  );
}
