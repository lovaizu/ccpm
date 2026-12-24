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

function widthPxOf(id: string): number | undefined {
  const pane = document.getElementById(id);
  return pane === null ? undefined : Math.round(pane.getBoundingClientRect().width);
}

/**
 * Where `together` is true, the panes scroll as one, so what lies side by side in them stays side
 * by side.
 */
export function Panes(
  props: ParentProps<{
    together?: boolean;
    widthsPx?: Record<string, number | undefined>;
    hidden?: Record<string, boolean>;
    /**
     * Whether a pane beside the whole row is hidden. The room that it leaves or takes back is for
     * the panes that no width is kept of.
     */
    hiddenBeside?: boolean;
    onWidthPx?: (id: string, widthPx: number) => void;
  }>,
) {
  const together = () => props.together === true;
  const controller = createResizableController();
  const shownPx = new Map<string, number>();
  const beforeHidingPx = new Map<string, number>();
  const resize = (id: string, widthPx: number) => controller.resize(id, `${widthPx}px`);
  let row: HTMLDivElement | undefined;
  // UI SDK takes a width as a share of the row that it last measured, and measures a row that
  // changed only in the next frame.
  const afterRowMeasured = (act: () => void) => {
    if (row === undefined) return;
    const observer = new ResizeObserver(() => {
      observer.disconnect();
      requestAnimationFrame(act);
    });
    observer.observe(row);
  };
  createEffect(
    () => ({
      widthsPx: { ...props.widthsPx },
      hidden: { ...props.hidden },
      hiddenBeside: props.hiddenBeside,
      // Measured here, as each effect's first part runs before the second part of any, in which the
      // panes around these take their new widths.
      beforePx: Object.keys(props.widthsPx ?? {}).map((id) => [id, widthPxOf(id)] as const),
    }),
    ({ widthsPx, hidden, hiddenBeside, beforePx }, was) => {
      const toStayPx = new Map(beforePx);
      for (const [id, widthPx] of widthsToGive(widthsPx, shownPx)) {
        shownPx.set(id, widthPx);
        toStayPx.set(id, widthPx);
        resize(id, widthPx);
      }
      if (was !== undefined && was.hiddenBeside !== hiddenBeside) {
        afterRowMeasured(() => {
          for (const [id, widthPx] of toStayPx) if (widthPx !== undefined) resize(id, widthPx);
        });
      }
      for (const [id, isHidden] of Object.entries(hidden)) {
        if (isHidden === controller.isCollapsed(id)) continue;
        if (isHidden) {
          const widthPx = widthPxOf(id);
          if (widthPx !== undefined) beforeHidingPx.set(id, widthPx);
          // By resize(), as collapse() doesn't see yet that the pane has just become collapsible.
          controller.resize(id, 0);
        } else {
          controller.expand(id);
          // expand() gives back a share of the row, which is another width once the window changed.
          const widthPx = beforeHidingPx.get(id);
          if (widthPx !== undefined) resize(id, widthPx);
        }
      }
    },
  );
  // Only a width that the user gives is theirs to keep, never the 0 of a pane that the page hides.
  const tellWidths = (_layout: number[], { reason }: { reason: string }) => {
    if (reason === "imperative") return;
    for (const id of Object.keys(props.widthsPx ?? {})) {
      const widthPx = widthPxOf(id);
      if (widthPx === undefined) continue;
      shownPx.set(id, widthPx);
      props.onWidthPx?.(id, widthPx);
    }
  };
  return (
    <div ref={(element) => (row = element)} class={["h-full", { "overflow-y-auto": together() }]}>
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
    hidden?: boolean;
    class?: string;
  }>,
) {
  return (
    // Collapsible only while it's hidden, as UI SDK also collapses a collapsible pane on its own as
    // the window narrows, and at a double-click on its border.
    <ResizablePanel
      id={props.id}
      class={["p-0", props.class]}
      defaultSize={props.size}
      minSize={props.min}
      maxSize={props.max}
      collapsible={props.hidden}
    >
      {props.children}
    </ResizablePanel>
  );
}

export function PaneBorder(props: { label: string; hidden?: boolean }) {
  return (
    <ResizableHandle
      class="bg-rule data-dragging:bg-input data-hovering:bg-input hover:bg-input focus-visible:bg-input"
      aria-label={props.label}
      hidden={props.hidden}
    />
  );
}
