// Where the cards in a lane beside a document lie: each beside what it's about, down the lane in the
// order given, pushed down below the one before where the two would overlap, and the anchored one
// kept beside what it's about while the cards above it have room to move up, as Google Docs lays
// its comments beside the text.
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled } from "solid-js";

// A card of a lane: its `key`, and `top`, the distance in pixels from the lane's top to what it's
// about.
type Card = { key: string; top: number };

// The room in pixels between two cards, the 2 of the spacing scale.
const GAP = 8;

// The tops of `cards`, each as tall as `height` gives, and the lane's height below the last.
function stack(
  cards: Card[],
  height: (key: string) => number,
  anchor: string | undefined,
): { tops: Map<string, number>; bottom: number } {
  const at = cards.findIndex((card) => card.key === anchor);
  // Above the anchored card, from it upward, each ends no lower than the room above the next.
  let below = Number.POSITIVE_INFINITY;
  const raised = cards
    .toReversed()
    .map((card, fromEnd) => {
      const top =
        cards.length - 1 - fromEnd < at
          ? Math.min(card.top, below - GAP - height(card.key))
          : card.top;
      below = top;
      return { key: card.key, top };
    })
    .toReversed();
  // From the top down, none starts above the lane's top or over the one before.
  let bottom = -GAP;
  const placed = new Map<string, number>();
  for (const card of raised) {
    const top = Math.max(card.top, bottom + GAP);
    placed.set(card.key, top);
    bottom = top + height(card.key);
  }
  return { tops: placed, bottom: Math.max(bottom, 0) };
}

/**
 * Lays `cards`, given in their order down the document, in a column as wide as the lane, each
 * showing what `children` gives for it and starting at its `top` where the cards before it leave
 * room, or else just below the one before. The card whose key is `anchor` starts at its own `top`
 * where the cards above it can move up to make room, and the cards below it move down. The lane is
 * as tall as its cards reach, and lays them out again as any of them grows or shrinks.
 */
export default function Lane<T extends Card>(props: {
  cards: T[];
  anchor: string | undefined;
  children: (card: () => T) => JSX.Element;
}) {
  const [heights, setHeights] = createSignal<ReadonlyMap<string, number>>(new Map());
  // The key of each card's box, for the observer to tell which card grew or shrank.
  const keys = new WeakMap<Element, string>();
  const observer = new ResizeObserver((entries) => {
    const next = new Map(heights());
    for (const entry of entries) {
      const key = keys.get(entry.target);
      if (key !== undefined) next.set(key, entry.borderBoxSize[0]?.blockSize ?? 0);
    }
    setHeights(next);
  });
  onSettled(() => () => observer.disconnect());
  const layout = createMemo(() =>
    stack(props.cards, (key) => heights().get(key) ?? 0, props.anchor),
  );
  return (
    <div class="relative" style={{ height: `${layout().bottom}px` }}>
      <For each={props.cards} keyed={(card) => card.key}>
        {(card) => {
          let box: HTMLDivElement | undefined;
          // A card that leaves the lane is no longer watched.
          onSettled(() => () => {
            if (box !== undefined) observer.unobserve(box);
          });
          return (
            <div
              class="absolute inset-x-0"
              style={{ top: `${layout().tops.get(card().key) ?? 0}px` }}
              ref={(element) => {
                box = element;
                keys.set(element, card().key);
                observer.observe(element);
              }}
            >
              {props.children(card)}
            </div>
          );
        }}
      </For>
    </div>
  );
}
