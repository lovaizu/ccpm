import type { Thread } from "../../../../../plugins/spot/contract/thread";
import { cardKeyOfElement, FORM_CARD_KEY } from "./pageMoves";

type Group = { key: string; topPx: number; element: number; threads: Thread[] };

type LaneCard = (Group & { kind: "threads" }) | { kind: "form"; key: string; topPx: number };

export function groupsOf(
  threads: Thread[],
  elementOf: (thread: Thread) => number,
  topPxOf: (element: number) => number,
  open: string | undefined,
): Group[] {
  const byElement = new Map<number, Thread[]>();
  for (const thread of threads) {
    const element = elementOf(thread);
    byElement.set(element, [...(byElement.get(element) ?? []), thread]);
  }
  return [...byElement.entries()]
    .map(([element, held]) => ({
      key: cardKeyOfElement(element),
      topPx: topPxOf(element),
      element,
      threads: [
        ...held.filter((thread) => thread.id === open),
        ...held.filter((thread) => thread.id !== open),
      ],
    }))
    .sort(byPlace);
}

function byPlace(one: { topPx: number; element: number }, other: typeof one): number {
  return one.topPx - other.topPx || one.element - other.element;
}

export function cardsOf(
  groups: Group[],
  form: { element: number; topPx: number } | undefined,
): LaneCard[] {
  const all: LaneCard[] = groups.map((group) => ({ ...group, kind: "threads" }));
  if (form === undefined) return all;
  const at = all.findIndex((card) => card.kind === "threads" && byPlace(card, form) >= 0);
  const card: LaneCard = { kind: "form", key: FORM_CARD_KEY, topPx: form.topPx };
  return at === -1 ? [...all, card] : [...all.slice(0, at), card, ...all.slice(at)];
}

export function anchorOf(
  groups: Group[],
  open: string | undefined,
  hasForm: boolean,
): string | undefined {
  if (hasForm) return FORM_CARD_KEY;
  return groups.find((group) => group.threads.some((thread) => thread.id === open))?.key;
}

export function threadsIn(card: LaneCard): Thread[] {
  return card.kind === "threads" ? card.threads : [];
}
