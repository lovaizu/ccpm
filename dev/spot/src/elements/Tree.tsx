// How a tree of paths looks, the pink dot of a new answer marking only what the user acts on.
import {
  createTreeController,
  Tree as UiTree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  treeFromPaths,
  type TreeItemData,
  type TreeItemState,
} from "@ui-sdk/solid/tree";
import { createSignal, For, Match, type ParentProps, Show, Switch } from "solid-js";
import Dot from "./Dot";
import IconButton from "./IconButton";
import { ChevronsApart, ChevronsTogether } from "./Icons";
import PaneHeader from "./PaneHeader";

type RowEnds = {
  counts: ReadonlyMap<string, number>;
  marked: ReadonlySet<string>;
  countLabel: (count: number) => string;
  markLabel: string;
  fresh: ReadonlySet<string>;
  freshLabel: string;
  holdsFreshLabel: string;
};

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
            {(state: TreeItemState) => (
              <>
                <Show when={item.children}>
                  <TreeItemIndicator />
                </Show>
                <span>{item.label}</span>
                {/* An open folder's items show their own marks, so the folder's would repeat them. */}
                <Show when={!state.expanded}>
                  <RowEnd value={item.value} ends={props.ends} />
                </Show>
              </>
            )}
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

export default function Tree(props: {
  label: string;
  openAllLabel: string;
  foldAllLabel: string;
  paths: string[];
  folders: ReadonlySet<string>;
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
  const controller = createTreeController();
  // The controller's own getExpanded() isn't reactive, and the button's label follows the folders.
  const [open, setOpen] = createSignal<string[]>([]);
  const isAllOpen = () => props.folders.isSubsetOf(new Set(open()));
  // Not by expandAll(), which from then on opens again each folder that the user folds, once the
  // folder around it opens.
  const openAll = () => controller.setExpanded([...controller.getExpanded(), ...props.folders]);
  const turnAll = () => void (isAllOpen() ? controller.collapseAll() : openAll());
  return (
    <div class="flex h-full flex-col">
      <PaneHeader class="shrink-0 justify-end bg-canvas px-1">
        <Show when={props.folders.size > 0}>
          <IconButton
            label={isAllOpen() ? props.foldAllLabel : props.openAllLabel}
            onClick={turnAll}
          >
            <Show when={isAllOpen()} fallback={<ChevronsApart />}>
              <ChevronsTogether />
            </Show>
          </IconButton>
        </Show>
      </PaneHeader>
      {/* The tree scrolls under its header, not behind it, so that no button covers a focused row. */}
      <div class="min-h-0 flex-1 overflow-auto">
        <UiTree
          controller={controller}
          aria-label={props.label}
          class="p-1"
          paths={props.paths}
          mode="none"
          current={props.current ?? null}
          onExpandedChange={(expanded) => setOpen(expanded)}
          onAction={(value) => props.onChoose(value)}
        >
          <Rows items={treeFromPaths(props.paths)} ends={props} />
        </UiTree>
      </div>
    </div>
  );
}
