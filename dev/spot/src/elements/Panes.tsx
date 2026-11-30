// How panes side by side look: each filling the height it's given and scrolling its own content,
// with a thin rule between each two, which the user drags to share the width between them, or moves
// by the arrow keys once it has focus, as UI SDK's resizable group does.
import {
  Resizable,
  ResizableHandle,
  ResizablePanel,
  type ResizableSize,
} from "@ui-sdk/solid/resizable";
import type { ParentProps } from "solid-js";

/** Lays its `Pane`s and `PaneBorder`s out in a row across the whole of the place it's given. */
export function Panes(props: ParentProps) {
  return <Resizable class="h-full min-h-0 rounded-none border-0">{props.children}</Resizable>;
}

/**
 * A pane showing `children`, scrolled on its own, that starts at `size`, a percentage of the row's
 * width as a number or a string in `%`, `px` or `rem`, or takes what the panes with a size leave,
 * and that the user resizes no narrower than `min` and no wider than `max`.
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
      class={["overflow-auto p-0", props.class]}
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
      class="bg-rule data-dragging:bg-pencil data-hovering:bg-pencil hover:bg-pencil focus-visible:bg-pencil"
      aria-label={props.label}
    />
  );
}
