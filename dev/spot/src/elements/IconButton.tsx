// How a button with an icon looks and acts: quiet, or raised over what scrolls under it, and named by
// a tooltip, as UI SDK's tooltip does.
import type { JSX } from "@solidjs/web";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip";
import { createSignal, Show } from "solid-js";
import Dot from "./Dot";

/**
 * A button showing `children`, an icon, followed by `code` where given, a short word of the state
 * in use, such as `EN`, named by `label` to screen readers and in a tooltip, and, where `unseen`
 * is true, by the pink dot of a new answer, which `label` is to say too. Where `raised` is
 * true, it lies on the ground of what's raised, within an edge, so it reads over what it lies on.
 * `onClick` runs on a press, and a Promise it returns keeps the button dimmed, ignoring presses,
 * until it settles.
 */
export default function IconButton(props: {
  label: string;
  code?: string;
  raised?: boolean;
  unseen?: boolean;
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
        class={[
          "h-8 min-w-8 gap-1 rounded-control text-ink-muted hover:bg-hover hover:text-ink active:translate-y-px aria-disabled:opacity-50",
          props.raised === true ? "border-rule bg-raised" : "border-transparent bg-transparent",
          props.code === undefined ? "p-0" : "px-2 text-small font-medium",
        ]}
        onClick={() => void press()}
      >
        {props.children}
        <Show when={props.code}>{(code) => <span>{code()}</span>}</Show>
        <Show when={props.unseen}>
          <Dot />
        </Show>
      </TooltipTrigger>
      <TooltipContent class="rounded-control text-small">{props.label}</TooltipContent>
    </Tooltip>
  );
}
