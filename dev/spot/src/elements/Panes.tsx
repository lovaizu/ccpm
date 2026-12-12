// How panes side by side look and share the width.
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
 * Where `together` is true, the panes scroll as one, so what lies side by side in them stays side
 * by side.
 */
export function Panes(
  props: ParentProps<{
    together?: boolean;
    /** In CSS pixels. */
    widths?: Record<string, number | undefined>;
    /** `width` is in whole CSS pixels. */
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

export function Pane(
  props: ParentProps<{
    id?: string;
    /** A bare number is a percentage of the row's width. */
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

export function PaneBorder(props: { label: string }) {
  return (
    <ResizableHandle
      class="bg-rule data-dragging:bg-input data-hovering:bg-input hover:bg-input focus-visible:bg-input"
      aria-label={props.label}
    />
  );
}
