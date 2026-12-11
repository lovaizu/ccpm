// How panes side by side look: each scrolling its own content, or all scrolling as one, with a thin
// rule between each two that the user drags, or moves by the arrow keys, to share the width.
import {
  createResizableController,
  Resizable,
  ResizableHandle,
  ResizablePanel,
  type ResizableSize,
} from "@ui-sdk/solid/resizable";
import { createEffect, type ParentProps } from "solid-js";
import { widthsToGive } from "./paneWidths";

/**
 * Lays its `Pane`s and `PaneBorder`s out in a row across the whole of the place it's given. Each
 * pane scrolls on its own, or, where `together` is true, the row grows as tall as its tallest pane
 * and scrolls as one, so what lies side by side in the panes stays side by side, and an element
 * that sticks to the top of a pane sticks to the top of the row. Each pane whose `id` `widths`
 * names takes that width, in CSS pixels, within its bounds, once it's given, and each time it
 * changes to one that the pane doesn't already have; once the user ends a drag or a key press on a
 * border, `onWidth` is called with the id and the width, in whole CSS pixels, of each pane that
 * `widths` names.
 */
export function Panes(
  props: ParentProps<{
    together?: boolean;
    widths?: Record<string, number | undefined>;
    onWidth?: (id: string, width: number) => void;
  }>,
) {
  const together = () => props.together === true;
  const controller = createResizableController();
  const shown = new Map<string, number>();
  createEffect(
    () => ({ ...props.widths }),
    (widths) => {
      for (const [id, width] of widthsToGive(widths, shown)) {
        shown.set(id, width);
        controller.resize(id, `${width}px`);
      }
    },
  );
  const tellWidths = () => {
    for (const id of Object.keys(props.widths ?? {})) {
      const pane = document.getElementById(id);
      if (pane === null) continue;
      const width = Math.round(pane.getBoundingClientRect().width);
      shown.set(id, width);
      props.onWidth?.(id, width);
    }
  };
  return (
    <div class={["h-full", { "overflow-y-auto": together() }]}>
      {/* Clipped, not hidden, as UI SDK hides them: a box that hides what overflows it is one that
          a sticky element sticks in, though it never scrolls, while a clipped one is not. */}
      <Resizable
        controller={controller}
        onLayoutCommit={tellWidths}
        class={[
          "rounded-none border-0",
          together()
            ? "min-h-full overflow-clip *:data-[slot=resizable-panel]:overflow-clip"
            : "h-full min-h-0 *:data-[slot=resizable-panel]:overflow-auto",
        ]}
      >
        {props.children}
      </Resizable>
    </div>
  );
}

/**
 * A pane showing `children` that starts at `size`, a percentage of the row's width as a number or
 * a string in `%`, `px` or `rem`, or takes what the panes with a size leave, and that the user
 * resizes no narrower than `min` and no wider than `max`. `id`, the element's id, names it to
 * `Panes`'s `widths`.
 */
export function Pane(
  props: ParentProps<{
    id?: string;
    size?: ResizableSize;
    min?: ResizableSize;
    max?: ResizableSize;
    class?: string;
  }>,
) {
  return (
    <ResizablePanel
      id={props.id}
      class={["p-0", props.class]}
      defaultSize={props.size}
      minSize={props.min}
      maxSize={props.max}
    >
      {props.children}
    </ResizablePanel>
  );
}

/** The rule between the panes beside it, named by `label` to screen readers, as `Resize files`. */
export function PaneBorder(props: { label: string }) {
  return (
    <ResizableHandle
      class="bg-rule data-dragging:bg-input data-hovering:bg-input hover:bg-input focus-visible:bg-input"
      aria-label={props.label}
    />
  );
}
