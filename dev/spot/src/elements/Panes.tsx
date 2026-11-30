// How panes side by side look: each filling the height it's given and scrolling its own content,
// or all as tall as the tallest and scrolling as one, with a thin rule between each two, which the
// user drags to share the width between them, or moves by the arrow keys once it has focus, and a
// pane that narrows to a strip while it's folded, as UI SDK's resizable group does.
import {
  createResizableController,
  Resizable,
  ResizableHandle,
  ResizablePanel,
  type ResizableController,
  type ResizableSize,
} from "@ui-sdk/solid/resizable";
import {
  createContext,
  createEffect,
  createUniqueId,
  useContext,
  untrack,
  type ParentProps,
} from "solid-js";

// The row that a pane lies in: what folds and unfolds its panes, and what runs once the user ends a
// drag or a key that changed the row's layout.
type Row = { controller: ResizableController; settled: Set<() => void> };

const RowContext = createContext<Row>();

/**
 * Lays its `Pane`s and `PaneBorder`s out in a row across the whole of the place it's given. Each
 * pane scrolls on its own, or, where `together` is true, the row grows as tall as its tallest pane
 * and scrolls as one, so what lies side by side in the panes stays side by side, and an element
 * that sticks to the top of a pane sticks to the top of the row.
 */
export function Panes(props: ParentProps<{ together?: boolean }>) {
  const together = () => props.together === true;
  const row: Row = { controller: createResizableController(), settled: new Set() };
  return (
    <div class={["h-full", { "overflow-y-auto": together() }]}>
      {/* Clipped, not hidden, as UI SDK hides them: a box that hides what overflows it is one that
          a sticky element sticks in, though it never scrolls, while a clipped one is not. */}
      <Resizable
        class={[
          "rounded-none border-0",
          together()
            ? "min-h-full overflow-clip *:data-[slot=resizable-panel]:overflow-clip"
            : "h-full min-h-0 *:data-[slot=resizable-panel]:overflow-auto",
        ]}
        controller={row.controller}
        onLayoutCommit={() => {
          for (const settle of row.settled) settle();
        }}
      >
        <RowContext value={row}>{props.children}</RowContext>
      </Resizable>
    </div>
  );
}

/**
 * A pane showing `children` that starts at `size`, a percentage of the row's width as a number or
 * a string in `%`, `px` or `rem`, or takes what the panes with a size leave, and that the user
 * resizes no narrower than `min` and no wider than `max`. Where `fold` is given, the pane is
 * `fold.size` wide while `fold.folded` is true, and the width it had before, or `size`, once it's
 * false again; where the user drags it, or presses Enter on its border, down to `fold.size` while
 * `fold.folded` is false, it calls `fold.onFold`.
 */
export function Pane(
  props: ParentProps<{
    size?: ResizableSize;
    min?: ResizableSize;
    max?: ResizableSize;
    class?: string;
    fold?: { folded: boolean; size: ResizableSize; onFold: () => void };
  }>,
) {
  const row = useContext(RowContext);
  const id = createUniqueId();
  // A pane that starts folded starts at its folded width, as the row has no layout to fold it in
  // until it's laid out, and takes `size` as it first unfolds, as it had no width of its own before.
  const startsFolded = untrack(() => props.fold?.folded === true);
  let isSized = !startsFolded;
  createEffect(
    () => props.fold,
    (fold) => {
      if (fold === undefined) return;
      if (fold.folded) row.controller.collapse(id);
      else if (isSized || props.size === undefined) row.controller.expand(id);
      else isSized = row.controller.resize(id, props.size);
      const settle = () => {
        if (!fold.folded && row.controller.isCollapsed(id)) fold.onFold();
      };
      row.settled.add(settle);
      return () => row.settled.delete(settle);
    },
  );
  return (
    <ResizablePanel
      id={id}
      class={["p-0", props.class]}
      defaultSize={startsFolded ? props.fold?.size : props.size}
      minSize={props.min}
      maxSize={props.max}
      collapsible={props.fold !== undefined}
      collapsedSize={props.fold?.size}
    >
      {props.children}
    </ResizablePanel>
  );
}

/**
 * The rule between the panes beside it, named by `label` to screen readers, as `Resize files`. While
 * `disabled` is true, it stays where it is, and leaves the order of Tab.
 */
export function PaneBorder(props: { label: string; disabled?: boolean }) {
  return (
    <ResizableHandle
      class="bg-rule data-dragging:bg-spot data-hovering:bg-spot hover:bg-spot focus-visible:bg-spot data-disabled:bg-rule"
      aria-label={props.label}
      disabled={props.disabled}
    />
  );
}
