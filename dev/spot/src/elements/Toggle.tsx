import { Toggle as UiToggle } from "@ui-sdk/solid/toggle";
import type { ParentProps } from "solid-js";
import { buttonClass } from "./Button";

export default function Toggle(
  props: ParentProps<{ pressed: boolean; onPressed: (pressed: boolean) => void }>,
) {
  return (
    <UiToggle
      class={[...buttonClass(false, true), "aria-pressed:bg-mark aria-pressed:text-spot"]}
      pressed={props.pressed}
      onPressedChange={(pressed) => props.onPressed(pressed)}
    >
      {props.children}
    </UiToggle>
  );
}
