import { expect, test } from "bun:test";
import type { Preferences } from "../../../../../../plugins/spot/contract/preferences";
import { WrongMessage } from "../../../../../../plugins/spot/contract/message";
import { Refusal } from "../../../../../../plugins/spot/server/domain/refusal";
import {
  settingsIn,
  type UserSettings,
} from "../../../../../../plugins/spot/server/domain/settings";
import { thrown } from "../../thrown";

function settingsWith(
  preferences: Preferences = {},
  bindings?: string,
  keep: (next: Preferences) => void = () => {},
) {
  const path = "/home/u/.claude/keybindings.json";
  let file = preferences;
  return settingsIn({
    read: () => file,
    keep: (next) => {
      keep(next);
      file = next;
    },
    fileSystem: { keybindingsPath: path, keybindings: () => bindings },
  });
}

test("Given preferences kept with a model, when a width changes, then the rest stays, and when the model is null, then no model is kept", () => {
  const kept: Preferences[] = [];
  const settings = settingsWith({ model: "opus", language: "ja" }, undefined, (next) => {
    kept.push(next);
  });
  const widened = settings.change({ lane: 300 });
  const cleared = settings.change({ model: null });
  expect([widened, cleared, settings.preferences(), kept]).toEqual([
    { model: "opus", language: "ja", lane: 300 },
    { language: "ja", lane: 300 },
    { language: "ja", lane: 300 },
    [widened, cleared],
  ]);
});

test("Given preferences that can't be written, when one changes, then it is refused as unkept and the preferences stay", () => {
  const settings = settingsWith({ scheme: "dark" }, undefined, () => {
    throw new Error("EACCES");
  });
  expect([thrown(() => settings.change({ scheme: "light" })), settings.preferences()]).toEqual([
    { type: Refusal, message: "the change can't be kept: Error: EACCES" },
    { scheme: "dark" },
  ]);
});

test("Given preferences that another server kept since this one started, when one changes, then both are kept", () => {
  let file: Preferences = {};
  const fileSystem = { keybindingsPath: "", keybindings: () => undefined };
  const server = () =>
    settingsIn({
      read: () => file,
      keep: (next) => {
        file = next;
      },
      fileSystem,
    });
  const [first, second] = [server(), server()];
  first.change({ scheme: "dark" });
  second.change({ files: 300 });
  expect([file, first.preferences()]).toEqual([
    { scheme: "dark", files: 300 },
    { scheme: "dark", files: 300 },
  ]);
});

test.each([
  ["asked", (settings: UserSettings) => settings.preferences()],
  ["changed", (settings: UserSettings) => settings.change({ scheme: "light" })],
])(
  "Given preferences that can't be read, when they're %s, then it is refused as unread and nothing is written",
  (_what, use) => {
    const kept: Preferences[] = [];
    const settings = settingsIn({
      read: () => {
        throw new Error("EACCES");
      },
      keep: (next) => {
        kept.push(next);
      },
      fileSystem: { keybindingsPath: "", keybindings: () => undefined },
    });
    expect([thrown(() => use(settings)), kept]).toEqual([
      { type: Refusal, message: "the preferences can't be used: Error: EACCES" },
      [],
    ]);
  },
);

const keys = (submit: string[], newline: string[]) => ({ submit, newline });
const DEFAULT = keys(["enter"], ["shift+enter", "ctrl+j"]);
const chat = (bindings: Record<string, unknown>) =>
  JSON.stringify({ bindings: [{ context: "Chat", bindings }] });

test.each([
  ["no keybindings.json", undefined, DEFAULT],
  ["a keybindings.json with no bindings", "{}", DEFAULT],
  [
    "a Chat block that binds Ctrl+Enter to submit and Enter to a newline",
    chat({ "ctrl+enter": "chat:submit", enter: "chat:newline" }),
    keys(["ctrl+enter"], ["enter", "shift+enter", "ctrl+j"]),
  ],
  [
    "a Chat block that unbinds Ctrl+J and binds Shift+Enter to another action",
    chat({ "ctrl+j": null, "shift+enter": "chat:cancel" }),
    keys(["enter"], []),
  ],
  [
    "keystrokes spelled with other names, modifiers out of order, and capitals",
    chat({
      "Command+Option+Return": "chat:submit",
      "shift+control+esc": "chat:newline",
      "meta+super+win+opt+k": "chat:newline",
    }),
    keys(["enter", "alt+cmd+enter"], ["shift+enter", "ctrl+j", "ctrl+shift+escape", "alt+cmd+k"]),
  ],
  [
    "a chord, an unknown modifier, and a keystroke with no key",
    chat({ "ctrl+k ctrl+s": "chat:submit", "hyper+a": "chat:submit", "ctrl+": "chat:submit" }),
    DEFAULT,
  ],
  [
    "a block of another context",
    '{"bindings":[{"context":"Global","bindings":{"enter":"chat:newline"}}]}',
    DEFAULT,
  ],
])(
  "Given %s, when the keys are asked, then each is written out once, Shift+Enter among Claude Code's own though its keybindings documentation leaves it out",
  (_what, text, expected) => {
    expect(settingsWith({}, text).keys()).toEqual(expected);
  },
);

const FILE = "/home/u/.claude/keybindings.json";
const WHOLE = `${FILE} must be a JSON object whose "bindings" is an array of blocks`;
const BLOCK = `${FILE}: bindings[0] must be an object whose "bindings" maps keystrokes to actions`;

test("Given a keybindings.json that isn't JSON, when the keys are asked, then it is refused as wrong, naming the file and the parser's words", () => {
  const parser = thrown(() => JSON.parse("{"))?.message;
  expect(thrown(() => settingsWith({}, "{").keys())).toEqual({
    type: Refusal,
    message: `${FILE} isn't JSON: ${parser}`,
  });
});

test.each([
  ["that is a list", "[]", `${WHOLE}, not []`],
  ["whose bindings aren't an array", '{"bindings":{}}', `${WHOLE}, not {}`],
  ["with a block with no bindings", '{"bindings":[{"context":"Chat"}]}', `${BLOCK}, not left out`],
  ["with a block that isn't an object", '{"bindings":[1]}', `${BLOCK}, not 1`],
  [
    "that binds a key to a number",
    chat({ enter: 1 }),
    `${FILE}: bindings[0].bindings["enter"] must be an action's name or null, not 1`,
  ],
])(
  "Given a keybindings.json %s, when the keys are asked, then it is refused, naming what's wrong",
  (_what, text, message) => {
    expect(thrown(() => settingsWith({}, text).keys())).toEqual({ type: WrongMessage, message });
  },
);
