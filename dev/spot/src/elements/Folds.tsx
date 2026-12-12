// How cards that fold look and act, at most one open at a time, as UI SDK's accordion does.
import type { JSX } from "@solidjs/web";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/solid/accordion";
import type { ParentProps } from "solid-js";
import { cardClass } from "./Card";
import IconButton from "./IconButton";
import { ChevronDown, ChevronUp } from "./Icons";

/** A folded card stays in the page, hidden, so a draft in it stays too. */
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

export function Fold(
  props: ParentProps<{
    value: string;
    title: JSX.Element;
    foldLabel: string;
    onOpen: (value: string | undefined) => void;
  }>,
) {
  return (
    <AccordionItem class={["group min-w-0", cardClass]} value={props.value}>
      <AccordionHeader class="flex items-center">
        <AccordionTrigger class="min-w-0 flex-1 rounded-panel px-4 hover:bg-hover data-open:pr-0 data-open:hover:bg-transparent [&>svg]:-rotate-90 data-open:[&>svg]:hidden">
          {props.title}
          <ChevronDown />
        </AccordionTrigger>
        <span class="hidden pr-2 group-data-open:flex">
          <IconButton label={props.foldLabel} onClick={() => props.onOpen(undefined)}>
            <ChevronUp />
          </IconButton>
        </span>
      </AccordionHeader>
      <AccordionPanel class="px-4 text-ink">{props.children}</AccordionPanel>
    </AccordionItem>
  );
}
