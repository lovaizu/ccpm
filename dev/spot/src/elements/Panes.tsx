// How panes side by side look: each filling the height it's given and scrolling its own content,
// or all as tall as the tallest and scrolling as one, with a thin rule between each two, which the
// user drags to share the width between them, or moves by the arrow keys once it has focus, as UI
// SDK's resizable group does.
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
  type ResizableSize,
} from "@ui-sdk/solid/resizable";
import type { ParentProps } from "solid-js";

/**
 * Lays its `Pane`s and `PaneBorder`s out in a row across the whole of the place it's given. Each
 * pane scrolls on its own, or, where `together` is true, the row grows as tall as its tallest pane
 * and scrolls as one, so what lies side by side in the panes stays side by side, and an element
 * that sticks to the top of a pane sticks to the top of the row.
 */
export function Panes(props: ParentProps<{ together?: boolean }>) {
  const together = () => props.together === true;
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
      >
        {props.children}
      </Resizable>
    </div>
  );
}

/**
 * A pane showing `children` that starts at `size`, a percentage of the row's width as a number or
 * a string in `%`, `px` or `rem`, or takes what the panes with a size leave, and that the user
 * resizes no narrower than `min` and no wider than `max`.
 */
export function Pane(
  props: ParentProps<{
    size?: ResizableSize;
    min?: ResizableSize;
    max?: ResizableSize;
    class?: string;
  }>,
) {
  return (
    <ResizablePanel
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
      class="bg-rule data-dragging:bg-spot data-hovering:bg-spot hover:bg-spot focus-visible:bg-spot"
      aria-label={props.label}
    />
  );
}
