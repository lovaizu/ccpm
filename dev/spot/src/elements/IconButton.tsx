// How a button with an icon looks: 32px square around its 16px icon, as GitHub's, or as wide as a
// short code beside the icon takes, such as a language's, quiet, with no edge, or, where it lies over
// what scrolls under it, raised within a 1px edge, on the gray of hover while the pointer rests on
// it, and named by a tooltip as the pointer rests on it or focus reaches
// it, as UI SDK's tooltip does.
import type { JSX } from "@solidjs/web";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip";
import { createSignal, Show } from "solid-js";

/**
 * A button showing `children`, an icon, followed by `code` where given, a short word of the state
 * in use, such as `EN`, named by `label` to screen readers and in a tooltip. Where `raised` is
 * true, it lies on the ground of what's raised, within an edge, so it reads over what it lies on.
 * `onClick` runs on a press, and a Promise it returns keeps the button dimmed, ignoring presses,
 * until it settles.
 */
export default function IconButton(props: {
  label: string;
  code?: string;
  raised?: boolean;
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
      </TooltipTrigger>
      <TooltipContent class="rounded-control text-small">{props.label}</TooltipContent>
    </Tooltip>
  );
}
