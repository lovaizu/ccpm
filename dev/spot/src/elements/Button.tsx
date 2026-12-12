// How a button with a word looks and acts: filled with the spot's pink for the action that sends or
// confirms, else quiet.
import { Button as UiButton } from "@ui-sdk/solid/button";
import type { ComponentProps, ParentProps } from "solid-js";

/** For a part of UI SDK that draws as a button, such as a dialog's answer. */
export function buttonClass(primary: boolean, small = false): string[] {
  return [
    "rounded-control font-medium active:translate-y-px data-[pending]:opacity-50",
    small ? "h-7 px-2 text-small" : "px-3",
    primary ? "" : "border-transparent bg-hover hover:not-data-disabled:bg-hover-deep",
  ];
}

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
      class={buttonClass(props.primary === true, props.small === true)}
      data-variant={props.primary === true ? "solid" : undefined}
      disabled={props.disabled}
      onClick={props.onClick}
      pendingAnnouncement={props.pendingAnnouncement}
    >
      {props.children}
    </UiButton>
  );
}
