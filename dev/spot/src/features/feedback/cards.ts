import type { Thread } from "../../../../../plugins/spot/contract/thread";

const FORM_CARD_KEY = "form";

type Group = { key: string; topPx: number; element: number; threads: Thread[] };

type LaneCard = (Group & { kind: "threads" }) | { kind: "form"; key: string; topPx: number };

export function groupsOf(
  threads: Thread[],
  elementOf: (thread: Thread) => number,
  topPxOf: (element: number) => number,
  open: string | undefined,
  was: Group[] = [],
): Group[] {
  const byElement = new Map<number, Thread[]>();
  for (const thread of threads) {
    const element = elementOf(thread);
    byElement.set(element, [...(byElement.get(element) ?? []), thread]);
  }
  const groups = [...byElement.entries()].map(([element, held]) => ({
    element,
    threads: [
      ...held.filter((thread) => thread.id === open),
      ...held.filter((thread) => thread.id !== open),
    ],
  }));
  const keyOf = keysOf(groups, open, was);
  return groups
    .map((group) => ({ ...group, key: keyOf(group), topPx: topPxOf(group.element) }))
    .sort(byPlace);
}

function keysOf<G extends { threads: Thread[] }>(
  groups: G[],
  open: string | undefined,
  was: Group[],
): (group: G) => string {
  const keptOf = new Map(
    was.flatMap((group) => group.threads.map((thread) => [thread.id, group.key] as const)),
  );
  const taken = new Set(was.map((group) => group.key));
  const claimed = new Set<string>();
  const holdsOpen = (group: G) => Number(group.threads[0]?.id === open);
  const keys = new Map<G, string>();
  for (const group of groups.toSorted((one, other) => holdsOpen(other) - holdsOpen(one))) {
    let key = group.threads
      .map((thread) => keptOf.get(thread.id))
      .find((kept) => kept !== undefined && !claimed.has(kept));
    if (key === undefined) {
      key = String(group.threads[0]?.id);
      while (taken.has(key)) key = `${key}+`;
      taken.add(key);
    }
    claimed.add(key);
    keys.set(group, key);
  }
  return (group) => String(keys.get(group));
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
