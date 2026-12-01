// How a lane beside a document draws its cards: each in a box as wide as the lane, at the top that
// stack.ts gives it, by the height that each box has as the page lays it out.
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled } from "solid-js";
import { stack, type CardTop } from "./stack";

/**
 * Lays `cards`, given in their order down the document, in a column as wide as the lane, each
 * showing what `children` gives for it, where stack() of stack.ts places it with `anchor` kept
 * beside what it's about. The lane is as tall as its cards reach, and lays them out again as any of
 * them grows or shrinks.
 */
export default function Lane<T extends CardTop>(props: {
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
