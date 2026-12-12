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
  const raised = cards.map((card) => card.topPx);
  const at = cards.findIndex((card) => card.key === anchor);
  for (let index = at - 1; index >= 0; index--) {
    const card = cards[index] as CardTop;
    raised[index] = Math.min(
      card.topPx,
      (raised[index + 1] as number) - CARD_GAP_PX - heightPx(card.key),
    );
  }
  let bottom = -CARD_GAP_PX;
  const placed = new Map<string, number>();
  cards.forEach((card, index) => {
    const top = Math.max(raised[index] as number, bottom + CARD_GAP_PX);
    placed.set(card.key, top);
    bottom = top + heightPx(card.key);
  });
  return { topsPx: placed, bottomPx: Math.max(bottom, 0) };
}
