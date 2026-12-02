import { expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { newFolder } from "../folders";
import { thrown } from "../thrown";
import { runScript } from "./scripts";

// Runs keys for a user whose ~/.claude/keybindings.json holds `bindings`, or who has none where
// it's undefined, and gives what it wrote.
function keysWith(bindings: string | undefined) {
  const home = newFolder();
  mkdirSync(join(home, ".claude"));
  if (bindings !== undefined) writeFileSync(join(home, ".claude", "keybindings.json"), bindings);
  return { home, ran: runScript("keys", home, "{}", { HOME: home }) };
}

const keys = (submit: string[], newline: string[]) => ({
  exitCode: 0,
  stdout: `${JSON.stringify({ submit, newline })}\n`,
  stderr: "",
});

test("Given no keybindings.json, when keys runs, then it writes Claude Code's defaults", () => {
  expect(keysWith(undefined).ran).toEqual(keys(["enter"], ["shift+enter", "ctrl+j"]));
});

test("Given a keybindings.json with no bindings, when keys runs, then it writes Claude Code's defaults", () => {
  expect(keysWith("{}").ran).toEqual(keys(["enter"], ["shift+enter", "ctrl+j"]));
});

test("Given a Chat block that binds Ctrl+Enter to submit and Enter to a newline, when keys runs, then Ctrl+Enter submits and Enter breaks a line after the defaults", () => {
  const bindings = {
    bindings: [
      { context: "Chat", bindings: { "ctrl+enter": "chat:submit", enter: "chat:newline" } },
    ],
  };
  expect(keysWith(JSON.stringify(bindings)).ran).toEqual(
    keys(["ctrl+enter"], ["enter", "shift+enter", "ctrl+j"]),
  );
});

test("Given a Chat block that unbinds Ctrl+J and binds Shift+Enter to another action, when keys runs, then neither breaks a line", () => {
  const bindings = {
    bindings: [{ context: "Chat", bindings: { "ctrl+j": null, "shift+enter": "chat:cancel" } }],
  };
  expect(keysWith(JSON.stringify(bindings)).ran).toEqual(keys(["enter"], []));
});

test("Given keystrokes spelled with other names, modifiers out of order, and capitals, when keys runs, then each is written out once in Claude Code's order", () => {
  const bindings = {
    bindings: [
      {
        context: "Chat",
        bindings: {
          "Command+Option+Return": "chat:submit",
          "shift+control+esc": "chat:newline",
          "meta+super+win+opt+k": "chat:newline",
        },
      },
    ],
  };
  expect(keysWith(JSON.stringify(bindings)).ran).toEqual(
    keys(["enter", "alt+cmd+enter"], ["shift+enter", "ctrl+j", "ctrl+shift+escape", "alt+cmd+k"]),
  );
});

test("Given a chord, an unknown modifier, and a keystroke with no key, when keys runs, then none of them binds", () => {
  const bindings = {
    bindings: [
      {
        context: "Chat",
        bindings: {
          "ctrl+k ctrl+s": "chat:submit",
          "hyper+a": "chat:submit",
          "ctrl+": "chat:submit",
        },
      },
    ],
  };
  expect(keysWith(JSON.stringify(bindings)).ran).toEqual(
    keys(["enter"], ["shift+enter", "ctrl+j"]),
  );
});

test("Given a block of another context, when keys runs, then it changes no key", () => {
  const bindings = { bindings: [{ context: "Global", bindings: { enter: "chat:newline" } }] };
  expect(keysWith(JSON.stringify(bindings)).ran).toEqual(
    keys(["enter"], ["shift+enter", "ctrl+j"]),
  );
});

test("Given a keybindings.json that isn't JSON, when keys runs, then it exits with 1, naming the file and the parser's words", () => {
  const { home, ran } = keysWith("{");
  const parser = thrown(() => JSON.parse("{"))?.message;
  expect(ran).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: keys: ${home}/.claude/keybindings.json isn't JSON: ${parser}\n`,
  });
});

test("Given a keybindings.json that is a list, when keys runs, then it exits with 1, naming the file's form", () => {
  const { home, ran } = keysWith("[]");
  expect(ran).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: keys: ${home}/.claude/keybindings.json must be a JSON object whose "bindings" is an array of blocks\n`,
  });
});

test("Given bindings that aren't an array, when keys runs, then it exits with 1, naming the file's form", () => {
  const { home, ran } = keysWith('{"bindings":{}}');
  expect(ran).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: keys: ${home}/.claude/keybindings.json must be a JSON object whose "bindings" is an array of blocks\n`,
  });
});

test("Given a block with no bindings, when keys runs, then it exits with 1, naming the block", () => {
  const { home, ran } = keysWith('{"bindings":[{"context":"Chat"}]}');
  expect(ran).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: keys: ${home}/.claude/keybindings.json: bindings[0] must be an object whose "bindings" maps keystrokes to actions\n`,
  });
});

test("Given a block that isn't an object, when keys runs, then it exits with 1, naming the block", () => {
  const { home, ran } = keysWith('{"bindings":[1]}');
  expect(ran).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: keys: ${home}/.claude/keybindings.json: bindings[0] must be an object whose "bindings" maps keystrokes to actions\n`,
  });
});

test("Given a binding to a number, when keys runs, then it exits with 1, naming the binding", () => {
  const { home, ran } = keysWith('{"bindings":[{"context":"Chat","bindings":{"enter":1}}]}');
  expect(ran).toEqual({
    exitCode: 1,
    stdout: "",
    stderr: `spot: keys: ${home}/.claude/keybindings.json: bindings[0].bindings["enter"] must be an action's name or null\n`,
  });
});

test("Given a keybindings.json that is a folder, when keys runs, then it stops with the read's error", () => {
  const home = newFolder();
  mkdirSync(join(home, ".claude", "keybindings.json"), { recursive: true });
  const ran = runScript("keys", home, "{}", { HOME: home });
  expect([ran.exitCode, ran.stdout, ran.stderr.includes("EISDIR")]).toEqual([1, "", true]);
});
