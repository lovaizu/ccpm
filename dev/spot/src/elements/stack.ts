// Where the cards in a lane beside a document lie, as Google Docs lays its comments beside the
// text: each beside what it's about, and the anchored one kept there while the cards above it have
// room to move up.

/** `top` is the distance in pixels from the lane's top to what the card is about. */
export type CardTop = { key: string; top: number };

/** The 2 of the spacing scale. */
export const CARD_GAP = 8;

/** `cards` come in their order down the document. */
export function stack(
  cards: CardTop[],
  height: (key: string) => number,
  anchor: string | undefined,
): { tops: Map<string, number>; bottom: number } {
  const raised = cards.map((card) => card.top);
  const at = cards.findIndex((card) => card.key === anchor);
  for (let index = at - 1; index >= 0; index--) {
    const card = cards[index] as CardTop;
    raised[index] = Math.min(card.top, (raised[index + 1] as number) - CARD_GAP - height(card.key));
  }
  let bottom = -CARD_GAP;
  const placed = new Map<string, number>();
  cards.forEach((card, index) => {
    const top = Math.max(raised[index] as number, bottom + CARD_GAP);
    placed.set(card.key, top);
    bottom = top + height(card.key);
  });
  return { tops: placed, bottom: Math.max(bottom, 0) };
}
