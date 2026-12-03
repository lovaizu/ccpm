// How a tree of paths looks: folders first, each with the indicator of whether it's open, the
// current item marked in the grays, and an item with something to note carrying a count in a gray
// badge at its row's end, or a gray dot where it holds such an item, so that a folded folder shows
// it too. An item with something new to act on, and each folder that holds it, carries the pink dot
// of a new answer in place of the gray one, and beside its count, as the pink marks only what the
// user acts on.
import {
  Tree as UiTree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  treeFromPaths,
  type TreeItemData,
} from "@ui-sdk/solid/tree";
import { For, Match, type ParentProps, Show, Switch } from "solid-js";
import Dot from "./Dot";

// What each row shows at its end, and the words that say it to a screen reader.
type RowEnds = {
  counts: ReadonlyMap<string, number>;
  marked: ReadonlySet<string>;
  countLabel: (count: number) => string;
  markLabel: string;
  fresh: ReadonlySet<string>;
  freshLabel: string;
  holdsFreshLabel: string;
};

// A sign at a row's end, styled by `class`, which shows to the eye alone and says itself to a screen
// reader as `label`, after a space that keeps it apart from the item's name.
function Sign(props: ParentProps<{ class?: string; label: string }>) {
  return (
    <>
      <span class={["shrink-0", props.class]} aria-hidden="true">
        {props.children}
      </span>
      <span class="sr-only">{` ${props.label}`}</span>
    </>
  );
}

// The end of the row of `value`: its count where it has one, with the pink dot after it where it's
// fresh; else the pink dot where it holds a fresh item, or the gray dot where it's marked.
function RowEnd(props: { value: string; ends: RowEnds }) {
  const fresh = () => props.ends.fresh.has(props.value);
  return (
    <span class="ml-auto flex shrink-0 items-center gap-1.5">
      <Switch>
        <Match when={props.ends.counts.get(props.value)}>
          {(count) => (
            <>
              <Sign
                class="rounded-full bg-hover-deep px-1.5 text-small font-medium text-ink tabular-nums"
                label={props.ends.countLabel(count())}
              >
                {count()}
              </Sign>
              <Show when={fresh()}>
                <Sign label={props.ends.freshLabel}>
                  <Dot />
                </Sign>
              </Show>
            </>
          )}
        </Match>
        <Match when={fresh()}>
          <Sign label={props.ends.holdsFreshLabel}>
            <Dot />
          </Sign>
        </Match>
        <Match when={props.ends.marked.has(props.value)}>
          <Sign class="block size-1.5 rounded-full bg-ink-muted" label={props.ends.markLabel} />
        </Match>
      </Switch>
    </span>
  );
}

// Each folder's row carries the indicator of whether it's open, which the tree's bare rows lack.
function Rows(props: { items: TreeItemData[]; ends: RowEnds }) {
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
            <RowEnd value={item.value} ends={props.ends} />
          </TreeItemLabel>
          <Show when={item.children}>
            {(children) => (
              <TreeGroup>
                <Rows items={children()} ends={props.ends} />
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
 * path at `current` and opening its folders. `onChoose` gets the path of each item the user opens,
 * a folder's among them. The item of each path in `counts` carries its count at its row's end, said
 * to a screen reader as `countLabel` gives it, and each other item whose path is in `marked` a gray
 * dot, said as `markLabel`; a count of 0 shows as none. Each item whose path is in `fresh` carries
 * the pink dot of a new answer, after its count, said as `freshLabel`, or, with no count, in place of
 * the gray dot, said as `holdsFreshLabel`. Each shows, goes, or changes as they do.
 */
export default function Tree(props: {
  label: string;
  paths: string[];
  current: string | undefined;
  onChoose: (path: string) => void;
  counts: ReadonlyMap<string, number>;
  marked: ReadonlySet<string>;
  countLabel: (count: number) => string;
  markLabel: string;
  fresh: ReadonlySet<string>;
  freshLabel: string;
  holdsFreshLabel: string;
}) {
  return (
    <UiTree
      aria-label={props.label}
      class="p-1"
      paths={props.paths}
      mode="none"
      current={props.current ?? null}
      onAction={(value) => props.onChoose(value)}
    >
      <Rows items={treeFromPaths(props.paths)} ends={props} />
    </UiTree>
  );
}
