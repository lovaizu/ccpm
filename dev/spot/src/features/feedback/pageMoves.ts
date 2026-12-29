import { type Accessor, createEffect, onSettled } from "solid-js";
import type { Exchange } from "../../../../../plugins/spot/contract/thread";

type Found = () => HTMLElement | undefined;

export const REACHED_CARD_ROOM = "scroll-mt-20 scroll-mb-12";

function drawnOf(exchange: Exchange): string {
  const permissions = exchange.permissions?.map((permission) => permission.ended).join();
  return `${exchange.id}:${exchange.state}:${exchange.messages?.length}:${permissions}:${exchange.stopped}:${exchange.failed ?? ""}`;
}

export function drawnInOpenCard(open: boolean, exchanges: readonly Exchange[]): string[] {
  return open ? exchanges.map(drawnOf) : [];
}

export function focusFieldOfNewForm(field: Found): void {
  onSettled(() => field()?.focus({ preventScroll: true }));
}

function showsIn(scroller: Element, field: Element): boolean {
  const [shown, at] = [scroller.getBoundingClientRect(), field.getBoundingClientRect()];
  return at.top >= shown.top && at.bottom <= shown.bottom;
}

export function useStillPageWhileWriting(field: Found): void {
  onSettled(() => {
    const written = field();
    const scroller = written?.closest("[data-scrolls]");
    if (!written || !scroller) return;
    const putBackAfterCaretScroll = () => {
      if (!showsIn(scroller, written)) return;
      const topPx = scroller.scrollTop;
      requestAnimationFrame(() => {
        scroller.scrollTop = topPx;
      });
    };
    written.addEventListener("beforeinput", putBackAfterCaretScroll);
    return () => written.removeEventListener("beforeinput", putBackAfterCaretScroll);
  });
}

export function useNewestInOpenCard(list: Found, drawn: Accessor<string[]>): void {
  createEffect(drawn, (now) => {
    if (now.length === 0) return;
    const found = list();
    found?.scrollTo({ top: found.scrollHeight });
  });
}

export function bringReachedCardIntoView(card: Found): void {
  onSettled(() => card()?.scrollIntoView({ block: "nearest" }));
}
