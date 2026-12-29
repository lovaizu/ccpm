import { type Accessor, createEffect, createMemo, onSettled } from "solid-js";
import type { Exchange } from "../../../../../plugins/spot/contract/thread";

type Found = () => HTMLElement | undefined;

export const FORM_CARD_KEY = "form";

export const cardKeyOfElement = (element: number): string => String(element);

export const OPENED_CARD_ROOM = "scroll-mt-12";

export const REACHED_CARD_ROOM = "scroll-mt-20 scroll-mb-12";

function drawnOf(exchange: Exchange): string {
  const permissions = exchange.permissions?.map((permission) => permission.ended).join();
  return `${exchange.id}:${exchange.state}:${exchange.messages?.length}:${permissions}:${exchange.stopped}:${exchange.failed ?? ""}`;
}

export function drawnInOpenCard(open: boolean, exchanges: readonly Exchange[]): string[] {
  return open ? exchanges.map(drawnOf) : [];
}

export function focusFieldOfNewForm(field: Found): void {
  onSettled(() => field()?.focus());
}

export function useNewestInOpenCard(list: Found, drawn: Accessor<string[]>): void {
  createEffect(drawn, (now) => {
    if (now.length === 0) return;
    const found = list();
    found?.scrollTo({ top: found.scrollHeight });
  });
}

export function useOpenedCardInView(card: Found, open: Accessor<boolean>): void {
  const isOpen = createMemo(open);
  createEffect(isOpen, (now) => {
    if (now) onSettled(() => card()?.scrollIntoView({ block: "nearest" }));
  });
}

export function bringReachedCardIntoView(card: Found): void {
  onSettled(() => card()?.scrollIntoView({ block: "nearest" }));
}
