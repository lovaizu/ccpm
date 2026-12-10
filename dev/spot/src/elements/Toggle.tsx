// How a button with a word that stays pressed looks: as a quiet button with a word in the small
// size, taking the `mark` and the pink while pressed, as what the user acts on, and saying what it
// does in a tooltip as the pointer rests on it or focus reaches it, as UI SDK's toggle and tooltip
// do, where its word alone doesn't say it.
import { Toggle as UiToggle } from "@ui-sdk/solid/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip";
import { type ParentProps, Show } from "solid-js";
import { buttonClass } from "./Button";

/**
 * A button showing `children`, a word, pressed while `pressed` is true, which a press calls
 * `onPressed` with the state it turns to, and `hint`, where given, describes in a tooltip, and to
 * screen readers.
 */
export default function Toggle(
  props: ParentProps<{ pressed: boolean; onPressed: (pressed: boolean) => void; hint?: string }>,
) {
  const toggle = (trigger: object) => (
    <UiToggle
      {...trigger}
      class={[...buttonClass(false, true), "aria-pressed:bg-mark aria-pressed:text-spot"]}
      pressed={props.pressed}
      onPressedChange={(pressed) => props.onPressed(pressed)}
    >
      {props.children}
    </UiToggle>
  );
  return (
    <Show when={props.hint} fallback={toggle({})}>
      {(hint) => (
        <Tooltip type="description">
          <TooltipTrigger render={toggle} />
          <TooltipContent class="rounded-control text-small">{hint()}</TooltipContent>
        </Tooltip>
      )}
    </Show>
  );
}
