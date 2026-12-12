// How a button with a word that stays pressed looks, as UI SDK's toggle does: in the pink while
// pressed, as what the user acts on.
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
