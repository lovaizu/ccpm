// Where the cards in a lane beside a document lie: each beside what it's about, down the lane in the
// order given, pushed down below the one before where the two would overlap, and the anchored one
// kept beside what it's about while the cards above it have room to move up, as Google Docs lays
// its comments beside the text.

/** A card's `key`, and `top`, the distance in pixels from the lane's top to what it's about. */
export type CardTop = { key: string; top: number };

/** The room in pixels between two cards, the 2 of the spacing scale. */
export const CARD_GAP = 8;

/**
 * Gives where each of `cards`, in their order down the document, starts, by its key, each as tall
 * as `height` gives for its key, and `bottom`, where the last ends, or 0 where `cards` is empty.
 * Each starts at its `top` where the cards before it leave room, or else `CARD_GAP` below the one
 * before, and none above the lane's top. The card whose key is `anchor` starts at its own `top`
 * where the cards above it can move up to make room.
 */
export function stack(
  cards: CardTop[],
  height: (key: string) => number,
  anchor: string | undefined,
): { tops: Map<string, number>; bottom: number } {
  const raised = cards.map((card) => card.top);
  // Above the anchored card, from it upward, each ends no lower than the room above the next.
  const at = cards.findIndex((card) => card.key === anchor);
  for (let index = at - 1; index >= 0; index--) {
    const card = cards[index] as CardTop;
    raised[index] = Math.min(card.top, (raised[index + 1] as number) - CARD_GAP - height(card.key));
  }
  // From the top down, none starts above the lane's top or over the one before.
  let bottom = -CARD_GAP;
  const placed = new Map<string, number>();
  cards.forEach((card, index) => {
    const top = Math.max(raised[index] as number, bottom + CARD_GAP);
    placed.set(card.key, top);
    bottom = top + height(card.key);
  });
  return { tops: placed, bottom: Math.max(bottom, 0) };
}
