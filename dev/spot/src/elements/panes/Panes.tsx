import {
  createResizableController,
  Resizable,
  ResizableHandle,
  ResizablePanel,
  type ResizableSize,
} from "@ui-sdk/solid/resizable";
import { createEffect, type ParentProps } from "solid-js";
import { widthsToGive } from "./paneWidths";

const CLIPPED_SO_THAT_HEADERS_STICK =
  "min-h-full overflow-clip *:data-[slot=resizable-panel]:overflow-clip";

function widthPxOf(id: string): number | undefined {
  const pane = document.getElementById(id);
  return pane === null ? undefined : Math.round(pane.getBoundingClientRect().width);
}

export function Panes(
  props: ParentProps<{
    scrollsTogether?: boolean;
    widthsPx?: Record<string, number | undefined>;
    hidden?: Record<string, boolean>;
    hiddenBeside?: boolean;
    onWidthPx?: (id: string, widthPx: number) => void;
  }>,
) {
  const scrollsTogether = () => props.scrollsTogether === true;
  const controller = createResizableController();
  const shownPx = new Map<string, number>();
  const beforeHidingPx = new Map<string, number>();
  const resize = (id: string, widthPx: number) => controller.resize(id, `${widthPx}px`);
  let row: HTMLDivElement | undefined;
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
          controller.resize(id, 0);
        } else {
          controller.expand(id);
          const widthPx = beforeHidingPx.get(id);
          if (widthPx !== undefined) resize(id, widthPx);
        }
      }
    },
  );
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
    <div
      ref={(element) => (row = element)}
      class={["h-full", { "overflow-y-auto": scrollsTogether() }]}
      data-scrolls={scrollsTogether() ? "" : undefined}
    >
      <Resizable
        controller={controller}
        onLayoutCommit={tellWidths}
        class={[
          "rounded-none border-0",
          scrollsTogether()
            ? CLIPPED_SO_THAT_HEADERS_STICK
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
    size?: ResizableSize;
    min?: ResizableSize;
    max?: ResizableSize;
    hidden?: boolean;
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
