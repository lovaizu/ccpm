import { bodyOf, notices, reply, settle } from "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { open, settle as settleResult } from "../../../../src/state/commands";
import { actionOf, keysShown, readKeys } from "../../../../src/state/keys";

const TREE = JSON.parse(bodyOf("POST /api/commands, tree")).id as string;

// Reads the keys, as the command's result is `result`.
async function readWith(result: unknown): Promise<void> {
  open();
  reply("POST /api/commands, tree");
  const read = readKeys();
  await settle();
  settleResult(TREE, result);
  await read;
  flush();
}

const press = (key: string, more: KeyboardEventInit = {}) =>
  new KeyboardEvent("keydown", { key, ...more });

test("Given Claude Code's default keys, when Enter, Shift+Enter, Ctrl+J and a letter are pressed, then Enter sends, the other two break a line, and the letter does nothing", async () => {
  await readWith({ submit: ["enter"], newline: ["shift+enter", "ctrl+j"] });
  expect([
    actionOf(press("Enter")),
    actionOf(press("Enter", { shiftKey: true })),
    actionOf(press("j", { ctrlKey: true })),
    actionOf(press("a")),
    keysShown(),
  ]).toEqual([
    "send",
    "newline",
    "newline",
    undefined,
    { send: ["\u2066Enter\u2069"], newline: ["\u2066Shift+Enter\u2069", "\u2066Ctrl+J\u2069"] },
  ]);
});

test("Given an input method composing, when Enter confirms its conversion, then it sends nothing", async () => {
  await readWith({ submit: ["enter"], newline: [] });
  expect(actionOf(press("Enter", { isComposing: true }))).toBeUndefined();
});

test("Given keys that can't be read, when the page reads them, then the user is told why and that the button sends until a reload", async () => {
  await readWith({
    error: "spot: keys: /home/user/.claude/keybindings.json isn't JSON: JSON Parse error",
  });
  expect((await notices()).at(-1)).toEqual({
    type: "error",
    title:
      "spot: can't read Claude Code's keybindings. Until you fix them and reload, send with the button under the field: spot: keys: /home/user/.claude/keybindings.json isn't JSON: JSON Parse error",
  });
});

test("Given a result with no newline list, when the page reads the keys, then the user is told the result has no list", async () => {
  await readWith({ submit: ["enter"] });
  expect((await notices()).at(-1)).toEqual({
    type: "error",
    title:
      "spot: can't read Claude Code's keybindings. Until you fix them and reload, send with the button under the field: spot: the keys result has no \"newline\" list of keystrokes",
  });
});

test("Given a result of null, when the page reads the keys, then the user is told the result has no submit list", async () => {
  await readWith(null);
  expect((await notices()).at(-1)).toEqual({
    type: "error",
    title:
      "spot: can't read Claude Code's keybindings. Until you fix them and reload, send with the button under the field: spot: the keys result has no \"submit\" list of keystrokes",
  });
});
