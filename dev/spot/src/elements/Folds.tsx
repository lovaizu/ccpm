// How a list of sections that fold looks: one open at a time, the others folded to their title
// rows, each row a heading with a chevron that turns as it opens, as UI SDK's accordion does.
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
 * Shows its `Fold`s with the one whose value is `open` open and the others folded. A press on a
 * folded one's row calls `onOpen` with its value. A folded section stays in the page, hidden, so a
 * draft in it stays too.
 */
export function Folds(props: ParentProps<{ open: string; onOpen: (value: string) => void }>) {
  return (
    <Accordion
      class="max-w-none border-rule"
      value={[props.open]}
      onValueChange={(value) => {
        const next = value[0];
        if (next !== undefined) props.onOpen(next);
      }}
      collapsible={false}
      keepMounted
    >
      {props.children}
    </Accordion>
  );
}

/** A section under the value `value` of its `Folds`, with `title` on its row and `children` in it. */
export function Fold(props: ParentProps<{ value: string; title: JSX.Element }>) {
  return (
    <AccordionItem class="border-rule" value={props.value}>
      <AccordionHeader>
        <AccordionTrigger class="px-3 hover:bg-hover data-open:cursor-default data-open:hover:bg-transparent [&>svg]:-rotate-90 data-open:[&>svg]:rotate-0">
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
      <AccordionPanel class="px-3 text-ink">{props.children}</AccordionPanel>
    </AccordionItem>
  );
}
