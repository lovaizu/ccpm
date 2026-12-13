// How a menu of actions looks, as UI SDK's menu does.
import type { JSX } from "@solidjs/web";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/solid/menu";
import { For } from "solid-js";

export type Action<T extends string> = { value: T; name: string };

export default function ActionMenu<T extends string>(props: {
  label: string;
  actions: readonly Action<T>[];
  disabled?: boolean;
  onChoose: (value: T) => void;
  children: JSX.Element;
}) {
  return (
    <Menu
      onAction={(value) => {
        const chosen = props.actions.find((action) => action.value === value);
        if (chosen !== undefined) props.onChoose(chosen.value);
      }}
    >
      <MenuTrigger
        aria-label={props.label}
        class="h-8 rounded-control border-transparent bg-transparent px-2 font-normal hover:bg-hover active:translate-y-px"
      >
        {props.children}
      </MenuTrigger>
      <MenuContent align="end" class="w-72 rounded-panel">
        <For each={props.actions}>
          {(action) => (
            <MenuItem value={action.value} label={action.name} disabled={props.disabled}>
              {action.name}
            </MenuItem>
          )}
        </For>
      </MenuContent>
    </Menu>
  );
}
