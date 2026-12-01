// How a button with an icon alone looks: 32px square around its 16px icon, as GitHub's, quiet, with
// no edge, on the gray of hover while the pointer rests on it, and named by a tooltip as the pointer rests on it or focus reaches it, as
// UI SDK's tooltip does.
import type { JSX } from "@solidjs/web";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip";
import { createSignal } from "solid-js";

/**
 * A button showing `children`, an icon, named by `label` to screen readers and in a tooltip. `onClick`
 * runs on a press, and a Promise it returns keeps the button dimmed, ignoring presses, until it
 * settles.
 */
export default function IconButton(props: {
  label: string;
  onClick: () => void | Promise<void>;
  children: JSX.Element;
}) {
  const [isPending, setPending] = createSignal(false);
  const press = async () => {
    if (isPending()) return;
    setPending(true);
    try {
      await props.onClick();
    } finally {
      setPending(false);
    }
  };
  return (
    <Tooltip type="label">
      <TooltipTrigger
        aria-label={props.label}
        aria-disabled={isPending() ? "true" : undefined}
        class="size-8 rounded-control p-0 border-transparent bg-transparent text-ink-muted hover:bg-hover hover:text-ink active:translate-y-px aria-disabled:opacity-50"
        onClick={() => void press()}
      >
        {props.children}
      </TooltipTrigger>
      <TooltipContent class="rounded-control text-small">{props.label}</TooltipContent>
    </Tooltip>
  );
}
