// Which cards the lane of a file's threads holds, in their order down the file, and which of them
// stays beside its element.
import type { Thread } from "../../state/feedback";

type Group = { key: string; top: number; element: number; threads: Thread[] };

type LaneCard = (Group & { kind: "threads" }) | { kind: "form"; key: string; top: number };

/** `topOf` gives pixels from the lane's top. */
export function groupsOf(
  threads: Thread[],
  elementOf: (thread: Thread) => number,
  topOf: (element: number) => number,
  open: string | undefined,
): Group[] {
  const byElement = new Map<number, Thread[]>();
  for (const thread of threads) {
    const element = elementOf(thread);
    byElement.set(element, [...(byElement.get(element) ?? []), thread]);
  }
  return [...byElement.entries()]
    .sort(([one], [other]) => one - other)
    .map(([element, held]) => ({
      key: String(element),
      top: topOf(element),
      element,
      threads: [
        ...held.filter((thread) => thread.id === open),
        ...held.filter((thread) => thread.id !== open),
      ],
    }));
}

export function cardsOf(
  groups: Group[],
  form: { element: number; top: number } | undefined,
): LaneCard[] {
  const all: LaneCard[] = groups.map((group) => ({ ...group, kind: "threads" }));
  if (form === undefined) return all;
  const at = all.findIndex((card) => card.kind === "threads" && card.element >= form.element);
  const card: LaneCard = { kind: "form", key: "form", top: form.top };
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
