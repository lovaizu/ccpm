// How a tree of paths looks: folders first, each with the indicator of whether it's open, and the
// current item marked in the grays, as the pink marks only what the user acts on.
import {
  Tree as UiTree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  treeFromPaths,
  type TreeItemData,
} from "@ui-sdk/solid/tree";
import { For, Show } from "solid-js";

// Each folder's row carries the indicator of whether it's open, which the tree's bare rows lack.
function Rows(props: { items: TreeItemData[] }) {
  return (
    <For each={props.items}>
      {(item) => (
        <TreeItem value={item.value}>
          {/* The focused row's ring reaches over the rows beside it, so the row lies above them,
              where none covers its ring. */}
          <TreeItemLabel class="rounded-control data-current:bg-hover data-current:font-semibold [[data-slot=tree-item]:focus-visible>&]:relative [[data-slot=tree-item]:focus-visible>&]:z-1">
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
 * Shows `paths` as a tree named by `label`, each folder a branch that opens and closes, marking the
 * path at `current` and opening its folders. `onAction` gets the path of each item the user opens,
 * a folder's among them.
 */
export default function Tree(props: {
  label: string;
  paths: string[];
  current: string | undefined;
  onAction: (path: string) => void;
}) {
  return (
    <UiTree
      aria-label={props.label}
      class="p-1"
      paths={props.paths}
      mode="none"
      current={props.current ?? null}
      onAction={(value) => props.onAction(value)}
    >
      <Rows items={treeFromPaths(props.paths)} />
    </UiTree>
  );
}
