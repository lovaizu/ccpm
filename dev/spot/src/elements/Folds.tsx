// How cards that fold look: at most one open at a time, each card set apart by a 1px edge and its
// own background, the others folded to their title rows, each row a heading with a chevron that
// points to the side, as UI SDK's accordion does; the open card's chevron gives way to a fold mark
// at its top right, a chevron pointing up, named as the pointer rests on it.
import type { JSX } from "@solidjs/web";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/solid/accordion";
import type { ParentProps } from "solid-js";
import IconButton from "./IconButton";
import { FoldUp } from "./Icons";

/**
 * Shows its `Fold`s, wherever they lie inside it, with the one whose value is `open` open and the
 * others folded, or all folded where `open` is undefined. A press on a folded one's row calls
 * `onOpen` with its value, and a press on the open one's row calls it with undefined. A folded
 * card stays in the page, hidden, so a draft in it stays too.
 */
export function Folds(
  props: ParentProps<{ open: string | undefined; onOpen: (value: string | undefined) => void }>,
) {
  return (
    <Accordion
      class="max-w-none border-0"
      value={props.open === undefined ? [] : [props.open]}
      onValueChange={(value) => props.onOpen(value[0])}
      keepMounted
    >
      {props.children}
    </Accordion>
  );
}

/**
 * A card under the value `value` of its `Folds`, with `title` on its row and `children` in it.
 * While it's open, the fold mark at its top right, named by `foldLabel` to screen readers and in a
 * tooltip, calls `onFold`, as a press on its row folds it too.
 */
export function Fold(
  props: ParentProps<{
    value: string;
    title: JSX.Element;
    foldLabel: string;
    onFold: () => void;
  }>,
) {
  return (
    <AccordionItem
      class="group min-w-0 rounded-panel border border-rule bg-float"
      value={props.value}
    >
      <AccordionHeader class="flex items-center">
        <AccordionTrigger class="min-w-0 flex-1 rounded-panel px-4 hover:bg-hover data-open:pr-0 data-open:hover:bg-transparent [&>svg]:-rotate-90 data-open:[&>svg]:hidden">
          {props.title}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </AccordionTrigger>
        <span class="hidden pr-2 group-data-open:flex">
          <IconButton label={props.foldLabel} onClick={() => props.onFold()}>
            <FoldUp />
          </IconButton>
        </span>
      </AccordionHeader>
      <AccordionPanel class="px-4 text-ink">{props.children}</AccordionPanel>
    </AccordionItem>
  );
}
