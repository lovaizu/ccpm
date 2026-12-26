// How the page shows the files of the session's repository, or those that its pull request changes,
// as a tree that marks where the threads not yet resolved lie, and where an answer waits that the
// user hasn't seen, so that the user notices it with its folder folded and follows it to the file.
import { createMemo, Show } from "solid-js";
import BelowHeader from "../../elements/BelowHeader";
import Hint from "../../elements/Hint";
import Tree from "../../elements/Tree";
import { useWords } from "../../i18n/words";
import { foldersHolding } from "./folders";

export default function FileTree(props: {
  paths: string[];
  onDiff: boolean;
  picked: string | undefined;
  /** The threads not yet resolved on each file. */
  counts: ReadonlyMap<string, number>;
  /** The files where an answer waits that the user hasn't seen. */
  unseen: ReadonlySet<string>;
  onPick: (path: string) => void;
}) {
  const files = createMemo(() => new Set(props.paths));
  const t = useWords();
  const marked = createMemo(() => foldersHolding(props.counts.keys()));
  const fresh = createMemo(() => new Set([...props.unseen, ...foldersHolding(props.unseen)]));
  return (
    <Show
      when={!props.onDiff || props.paths.length > 0}
      fallback={
        <BelowHeader>
          <Hint>{t("files.noChanges")}</Hint>
        </BelowHeader>
      }
    >
      <Tree
        label={t("files.label")}
        openAllLabel={t("files.openAll")}
        foldAllLabel={t("files.foldAll")}
        paths={props.paths}
        folders={foldersHolding(props.paths)}
        current={props.picked}
        onChoose={(path) => {
          if (files().has(path)) props.onPick(path);
        }}
        counts={props.counts}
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
