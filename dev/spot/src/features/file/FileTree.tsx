// How the page shows the files of the session's working folder: as a tree of folders, folders
// first, with the file the page shows marked and its folders open.
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  treeFromPaths,
  type TreeItemData,
} from "@ui-sdk/solid/tree";
import { createMemo, For, Show } from "solid-js";
import { pathsOfFiles } from "../../state/files";

// Each folder's row carries the indicator of whether it's open, which the tree's bare rows lack.
function Rows(props: { items: TreeItemData[] }) {
  return (
    <For each={props.items}>
      {(item) => (
        <TreeItem value={item.value}>
          <TreeItemLabel>
            <Show when={item.children}>
              <TreeItemIndicator />
            </Show>
            <span>{item.label}</span>
          </TreeItemLabel>
          <Show when={item.children}>
            {(children) => (
              <TreeGroup>
                <Rows items={children()} />
              </TreeGroup>
            )}
          </Show>
        </TreeItem>
      )}
    </For>
  );
}

/**
 * Shows the working folder's files, marking the one at `picked`, and calls `onPick` with the path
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
      aria-label="Files"
      class="p-1 text-sm"
      paths={paths()}
      mode="none"
      current={props.picked ?? null}
      onAction={(value) => {
        if (files().has(value)) props.onPick(value);
      }}
    >
      <Rows items={treeFromPaths(paths())} />
    </Tree>
  );
}
