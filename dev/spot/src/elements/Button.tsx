// How a button with a word looks: small corners and a 1px edge in the grays, or filled with the
// spot's pink for the action that sends, in the body's size or, small, in the small one, and it
// gives a little as it's pressed.
import { Button as UiButton } from "@ui-sdk/solid/button";
import type { ComponentProps, ParentProps } from "solid-js";

/**
 * A button showing `children`, filled where `primary` is true, and 28px tall in the small size
 * where `small` is true, as among the header's controls, or 32px tall in the body's. It's disabled
 * while `disabled` is true. `onClick` runs on a press, and a Promise it returns keeps the button
 * pending, ignoring presses, until it settles, with `pendingAnnouncement` told to screen readers
 * after a second.
 */
export default function Button(
  props: ParentProps<{
    primary?: boolean;
    small?: boolean;
    disabled?: boolean;
    onClick: ComponentProps<typeof UiButton>["onClick"];
    pendingAnnouncement?: string;
  }>,
) {
  return (
    <UiButton
      class={[
        "rounded-control font-medium active:translate-y-px data-[pending]:opacity-50",
        props.small === true ? "h-7 px-2 text-small" : "px-3",
      ]}
      data-variant={props.primary === true ? "solid" : undefined}
      disabled={props.disabled}
      onClick={props.onClick}
      pendingAnnouncement={props.pendingAnnouncement}
    >
      {props.children}
    </UiButton>
  );
}
