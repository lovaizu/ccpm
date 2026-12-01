// How a menu of actions looks that opens under what it's about: its trigger quiet, with no edge,
// on the gray of hover while the pointer rests on it, and each action its name over a line in the
// muted ink that says what it does, as UI SDK's menu does.
import type { JSX } from "@solidjs/web";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/solid/menu";
import { For } from "solid-js";

/** An action of the menu: its `value`, its `name`, and a line that says what it does. */
export type Action = { value: string; name: string; description: string };

/**
 * A button showing `children`, named by `label` to screen readers, that opens a menu of `actions`
 * under it. Choosing one calls `onAction` with its value and closes the menu. While `disabled` is
 * true, the actions show but run nothing.
 */
export default function ActionMenu(props: {
  label: string;
  actions: readonly Action[];
  disabled?: boolean;
  onAction: (value: string) => void;
  children: JSX.Element;
}) {
  return (
    <Menu onAction={(value) => props.onAction(value)}>
      <MenuTrigger
        aria-label={props.label}
        class="h-8 rounded-control border-transparent bg-transparent px-2 font-normal hover:bg-hover active:translate-y-px"
      >
        {props.children}
      </MenuTrigger>
      <MenuContent align="end" class="w-72 rounded-panel">
        <For each={props.actions}>
          {(action) => (
            <MenuItem
              value={action.value}
              label={action.name}
              disabled={props.disabled}
              class="flex-col items-start gap-0.5 py-1.5 whitespace-normal"
            >
              <span class="font-medium">{action.name}</span>
              <span class="text-small text-ink-muted">{action.description}</span>
            </MenuItem>
          )}
        </For>
      </MenuContent>
    </Menu>
  );
}
