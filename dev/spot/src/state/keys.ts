// Which key press in the comment form sends the comment and which breaks its line: those of the
// user's Claude Code, as spot's scripts/keys.ts reads them once the page opens.
import { formatShortcut, isComposing, matchesShortcut } from "@ui-sdk/core";
import { createSignal } from "solid-js";
import { t } from "../i18n/language";
import { ask } from "./commands";
import { showError } from "./notices";

export type KeyAction = "send" | "newline";

// No key sends or breaks a line by Claude Code's keys until they're read, or where they can't be.
const [keys, setKeys] = createSignal<{ submit: string[]; newline: string[] }>({
  submit: [],
  newline: [],
});

function keystrokesOf(result: unknown, field: string): string[] {
  const value = (result as Record<string, unknown> | null)?.[field];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(t("notice.noKeys", field));
  }
  return value;
}

export async function readKeys(): Promise<void> {
  try {
    const result = await ask("keys", {});
    setKeys({ submit: keystrokesOf(result, "submit"), newline: keystrokesOf(result, "newline") });
  } catch (error) {
    /* istanbul ignore if -- ask() and keystrokesOf() throw Error alone */
    if (!(error instanceof Error)) throw error;
    showError(new Error(t("notice.keysUnread", error.message)));
  }
}

/**
 * A press while an input method composes, such as the Enter that confirms a conversion, does none.
 */
export function actionOf(event: KeyboardEvent): KeyAction | undefined {
  if (isComposing(event)) return undefined;
  if (keys().submit.some((keystroke) => matchesShortcut(event, keystroke))) return "send";
  if (keys().newline.some((keystroke) => matchesShortcut(event, keystroke))) return "newline";
  return undefined;
}

export function keysShown(): Record<KeyAction, string[]> {
  return {
    send: keys().submit.map((keystroke) => formatShortcut(keystroke)),
    newline: keys().newline.map((keystroke) => formatShortcut(keystroke)),
  };
}
