import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled } from "solid-js";
import { stack, type CardTop, type Laid } from "../stack";

export default function Lane<T extends CardTop>(props: {
  cards: T[];
  anchor: string | undefined;
  laid: Laid | undefined;
  onGrown: (key: string, byPx: number) => void;
  children: (card: () => T) => JSX.Element;
}) {
  const [heights, setHeights] = createSignal<ReadonlyMap<string, number>>(new Map());
  const keys = new WeakMap<Element, string>();
  const observer = new ResizeObserver((entries) => {
    const was = heights();
    const next = new Map(was);
    for (const entry of entries) {
      const key = keys.get(entry.target);
      if (key !== undefined) next.set(key, entry.borderBoxSize[0]?.blockSize ?? 0);
    }
    setHeights(next);
    for (const [key, heightPx] of next) {
      const byPx = heightPx - (was.get(key) ?? heightPx);
      if (byPx > 0) props.onGrown(key, byPx);
    }
  });
  onSettled(() => () => observer.disconnect());
  const layout = createMemo(() =>
    stack(props.cards, (key) => heights().get(key) ?? 0, props.anchor, props.laid),
  );
  return (
    <div class="relative" style={{ height: `${layout().bottomPx}px` }}>
      <For each={props.cards} keyed={(card) => card.key}>
        {(card) => {
          let box: HTMLDivElement | undefined;
          onSettled(() => () => {
            if (box !== undefined) observer.unobserve(box);
          });
          return (
            <div
              class="absolute inset-x-0"
              style={{ top: `${layout().topsPx.get(card().key) ?? 0}px` }}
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
