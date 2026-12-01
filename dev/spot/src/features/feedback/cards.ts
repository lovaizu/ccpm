// Which cards the lane of a file's threads holds, in their order down the file: one for the threads
// on each element, and one for the new comment's form, and which of them stays beside its element.
import type { Thread } from "../../state/feedback";

/**
 * The threads on one element, the line it shows on or 0 for the file's header, under the key of
 * that line, with `top`, the distance in pixels from the lane's top to the element, the open thread
 * first and the others in the order they were opened.
 */
type Group = { key: string; top: number; element: number; threads: Thread[] };

/** A card of the lane: an element's threads, or the new comment's form, under the key `form`. */
type LaneCard = (Group & { kind: "threads" }) | { kind: "form"; key: string; top: number };

/**
 * Gives a group for each element that a thread of `threads` shows on, as `elementOf` gives it, in
 * the order of the elements down the file, each at `topOf(element)`, with the thread whose id is
 * `open` first; or [] where `threads` is empty.
 */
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

/**
 * Gives a card for each of `groups`, in their order, with, where `form` is given, the form's card
 * at `form.top` before the first group on its element or after it, or last where none is.
 */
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

/**
 * Gives the key of the card that stays beside its element: the form's where `hasForm` is true,
 * else the group's that holds the thread `open`, or undefined where none does.
 */
export function anchorOf(
  groups: Group[],
  open: string | undefined,
  hasForm: boolean,
): string | undefined {
  if (hasForm) return "form";
  return groups.find((group) => group.threads.some((thread) => thread.id === open))?.key;
}

/** Gives the threads that `card` holds, or [] for the form's. */
export function threadsOf(card: LaneCard): Thread[] {
  return card.kind === "threads" ? card.threads : [];
}
