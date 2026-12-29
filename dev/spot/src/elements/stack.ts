export type CardTop = { key: string; topPx: number };

export const CARD_GAP_PX = 8;

export type Laid = { key: string; shiftPx: number };

export function shiftToShow(
  topPx: number,
  heightPx: number,
  shown: { topPx: number; bottomPx: number },
): number {
  const lowestPx = shown.bottomPx - CARD_GAP_PX - heightPx;
  return Math.max(shown.topPx + CARD_GAP_PX, Math.min(topPx, lowestPx)) - topPx;
}

export function laidAt<T extends CardTop>(cards: T[], laid: Laid | undefined): T[] {
  return cards
    .map((card) => (card.key === laid?.key ? { ...card, topPx: card.topPx + laid.shiftPx } : card))
    .toSorted((one, other) => one.topPx - other.topPx);
}

export function stack(
  given: CardTop[],
  heightPx: (key: string) => number,
  anchor: string | undefined,
  laid?: Laid,
): { topsPx: Map<string, number>; bottomPx: number } {
  const cards = laidAt(given, laid);
  const at = cards.findIndex((card) => card.key === anchor);
  let below = Infinity;
  const raised = cards
    .slice(0, at + 1)
    .toReversed()
    .map((card) => {
      below = Math.min(card.topPx, below - CARD_GAP_PX - heightPx(card.key));
      return { key: card.key, topPx: below };
    })
    .toReversed();
  let bottom = -CARD_GAP_PX;
  const placed = new Map<string, number>();
  for (const card of [...raised, ...cards.slice(at + 1)]) {
    const top = Math.max(card.topPx, bottom + CARD_GAP_PX);
    placed.set(card.key, top);
    bottom = top + heightPx(card.key);
  }
  return { topsPx: placed, bottomPx: Math.max(bottom, 0) };
}
