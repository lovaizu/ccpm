// How a button looks: outlined, or filled with the blue pencil for the one action that a part of the
// page leads to.
import { Button as UiButton } from "@ui-sdk/solid/button";
import type { ComponentProps, ParentProps } from "solid-js";

/**
 * A button showing `children`, filled where `primary` is true. It's disabled while `disabled` is
 * true. `onClick` runs on a press, and a Promise it returns keeps the button pending, ignoring
 * presses, until it settles, with `pendingAnnouncement` told to screen readers after a second.
 */
export default function Button(
  props: ParentProps<{
    primary?: boolean;
    disabled?: boolean;
    onClick: ComponentProps<typeof UiButton>["onClick"];
    pendingAnnouncement?: string;
  }>,
) {
  return (
    <UiButton
      class="data-[pending]:opacity-50"
      data-variant={props.primary === true ? "solid" : undefined}
      disabled={props.disabled}
      onClick={props.onClick}
      pendingAnnouncement={props.pendingAnnouncement}
    >
      {props.children}
    </UiButton>
  );
}
