// How a button with a word looks: small corners, filled with the spot's pink for the action that
// sends or confirms, or else quiet, with no edge, on a light gray that deepens while the pointer
// rests on it, in the body's size or, small, in the small one, and it gives a little as it's
// pressed; and where it says more than its word, saying it in a tooltip as the pointer rests on it
// or focus reaches it, as UI SDK's tooltip does.
import { Button as UiButton } from "@ui-sdk/solid/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip";
import { type ComponentProps, type ParentProps, Show } from "solid-js";

/**
 * The classes of a button with a word, filled where `primary` is true and quiet where it isn't,
 * 28px tall in the small size where `small` is true, or 32px tall in the body's, for a part of UI
 * SDK that draws as a button, such as a dialog's answer.
 */
export function buttonClass(primary: boolean, small = false): string[] {
  return [
    "rounded-control font-medium active:translate-y-px data-[pending]:opacity-50",
    small ? "h-7 px-2 text-small" : "px-3",
    primary ? "" : "border-transparent bg-hover hover:not-data-disabled:bg-hover-deep",
  ];
}

/**
 * A button showing `children`, filled where `primary` is true, and 28px tall in the small size
 * where `small` is true, as among the header's controls, or 32px tall in the body's. It's disabled
 * while `disabled` is true. `onClick` runs on a press, and a Promise it returns keeps the button
 * pending, ignoring presses, until it settles, with `pendingAnnouncement` told to screen readers
 * after a second. `hint`, where given, describes it in a tooltip, and to screen readers.
 */
export default function Button(
  props: ParentProps<{
    primary?: boolean;
    small?: boolean;
    disabled?: boolean;
    onClick: ComponentProps<typeof UiButton>["onClick"];
    pendingAnnouncement?: string;
    hint?: string;
  }>,
) {
  const button = (trigger: Record<string, unknown> = {}) => (
    <UiButton
      {...trigger}
      class={buttonClass(props.primary === true, props.small === true)}
      data-variant={props.primary === true ? "solid" : undefined}
      disabled={props.disabled}
      onClick={props.onClick}
      pendingAnnouncement={props.pendingAnnouncement}
    >
      {props.children}
    </UiButton>
  );
  return (
    <Show when={props.hint} fallback={button()}>
      {(hint) => (
        <Tooltip type="description">
          <TooltipTrigger render={(trigger) => button(trigger)} />
          <TooltipContent class="rounded-control text-small">{hint()}</TooltipContent>
        </Tooltip>
      )}
    </Show>
  );
}
