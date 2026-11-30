// How cards that fold look: at most one open at a time, raised as a comic's panel, the others folded
// to their title rows, each row a heading with a chevron that turns as it opens, as UI SDK's
// accordion does.
import type { JSX } from "@solidjs/web";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/solid/accordion";
import type { ParentProps } from "solid-js";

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

/** A card under the value `value` of its `Folds`, with `title` on its row and `children` in it. */
export function Fold(props: ParentProps<{ value: string; title: JSX.Element }>) {
  return (
    <AccordionItem
      class="min-w-0 rounded-panel border-2 border-rule bg-float data-open:border-ink data-open:shadow-raised"
      value={props.value}
    >
      <AccordionHeader>
        <AccordionTrigger class="rounded-panel px-4 hover:bg-hover data-open:hover:bg-transparent [&>svg]:-rotate-90 data-open:[&>svg]:rotate-0">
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
      </AccordionHeader>
      <AccordionPanel class="px-4 text-ink">{props.children}</AccordionPanel>
    </AccordionItem>
  );
}
