// How a button with a word that stays pressed looks: as a quiet button with a word in the small
// size, taking the `mark` and the pink while pressed, as what the user acts on, as UI SDK's toggle
// does.
import { Toggle as UiToggle } from "@ui-sdk/solid/toggle";
import type { ParentProps } from "solid-js";
import { buttonClass } from "./Button";

/**
 * A button showing `children`, a word, pressed while `pressed` is true, which a press calls
 * `onPressed` with the state it turns to.
 */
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
