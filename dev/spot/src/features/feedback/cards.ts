// Which cards the lane of a file's threads holds, in the order their elements are drawn down the
// page, and which of them stays beside its element.
import type { Thread } from "../../../../../plugins/spot/contract/thread";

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
      key: String(element),
      topPx: topPxOf(element),
      element,
      threads: [
        ...held.filter((thread) => thread.id === open),
        ...held.filter((thread) => thread.id !== open),
      ],
    }))
    .sort(byPlace);
}

// By where each is drawn, as a kind may draw its elements out of their lines' order, such as a JSON
// object's pairs before its headings; by line where two share a place, such as before the page
// measures them.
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
  const card: LaneCard = { kind: "form", key: "form", topPx: form.topPx };
  return at === -1 ? [...all, card] : [...all.slice(0, at), card, ...all.slice(at)];
}

export function anchorOf(
  groups: Group[],
  open: string | undefined,
  hasForm: boolean,
): string | undefined {
  if (hasForm) return "form";
  return groups.find((group) => group.threads.some((thread) => thread.id === open))?.key;
}

export function threadsOf(card: LaneCard): Thread[] {
  return card.kind === "threads" ? card.threads : [];
}
