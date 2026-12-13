// Where the cards in a lane beside a document lie, as Google Docs lays its comments beside the
// text: each beside what it's about, and the anchored one kept there while the cards above it have
// room to move up.

export type CardTop = { key: string; topPx: number };

/** The 2 of the spacing scale. */
export const CARD_GAP_PX = 8;

/** `cards` come in their order down the document. */
export function stack(
  cards: CardTop[],
  heightPx: (key: string) => number,
  anchor: string | undefined,
): { topsPx: Map<string, number>; bottomPx: number } {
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
