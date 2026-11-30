// Which key press in the comment form sends the comment and which breaks its line: those of the
// user's Claude Code, as spot's scripts/keys.ts reads them once the page opens.
import { isComposing, matchesShortcut } from "@ui-sdk/core";
import { toast } from "@ui-sdk/solid/toast";
import { ask } from "./commands";

/** What a key press in the comment form does, where it does what Claude Code's prompt does. */
export type KeyAction = "send" | "newline";

// No key sends or breaks a line by Claude Code's keys until they're read, or where they can't be.
let keys: { submit: string[]; newline: string[] } = { submit: [], newline: [] };

// The result's field of keystrokes, as spot's scripts/keys.ts writes it.
function keystrokesOf(result: unknown, field: string): string[] {
  const value = (result as Record<string, unknown> | null)?.[field];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`spot: the result of keys holds no "${field}" of keystrokes`);
  }
  return value;
}

/**
 * Reads the keys with which the user's Claude Code submits a prompt and inserts a newline, for
 * `actionOf()`. Where they can't be read, as from a keybindings.json that isn't JSON, it notifies
 * the user of why, and that the comment form sends by its button alone until the page reloads.
 */
export async function readKeys(): Promise<void> {
  try {
    const result = await ask("keys", {});
    keys = { submit: keystrokesOf(result, "submit"), newline: keystrokesOf(result, "newline") };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    toast.error(
      `${error.message}. Until you fix it and reload the page, send a comment by its button.`,
    );
  }
}

/**
 * Gives what the key press does in the comment form: `send` for a key that submits a prompt in the
 * user's Claude Code, `newline` for one that inserts a newline there, or undefined for any other
 * key and for each press while an input method composes, such as the Enter that confirms a
 * conversion.
 */
export function actionOf(event: KeyboardEvent): KeyAction | undefined {
  if (isComposing(event)) return undefined;
  if (keys.submit.some((keystroke) => matchesShortcut(event, keystroke))) return "send";
  if (keys.newline.some((keystroke) => matchesShortcut(event, keystroke))) return "newline";
  return undefined;
}
