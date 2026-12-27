// What Preferences hold, and which keys send.
import * as v from "../../packages/valibot.js";
import { JsonObject, JsonRecord, parsed } from "../../contract/message";
import {
  preferencesOf,
  type Preferences,
  type PreferencesChange,
} from "../../contract/preferences";
import type { Keys } from "../../contract/reads";
import type { FileSystem } from "../infra/fileSystem";
import { keeping, reading, Refusal } from "./refusal";

export type UserSettings = {
  preferences(): Preferences;
  change(change: PreferencesChange): Preferences;
  /** The keys of the user's Claude Code, which the page's comment form takes as its own. */
  keys(): Keys;
};

const SUBMIT = "chat:submit";
const NEWLINE = "chat:newline";
// Claude Code's own bindings of the two actions in the Chat context. Shift+Enter, which its
// keybindings documentation leaves out, inserts a newline in each terminal it supports.
const DEFAULTS: ReadonlyArray<[string, string]> = [
  ["enter", SUBMIT],
  ["shift+enter", NEWLINE],
  ["ctrl+j", NEWLINE],
];
// Each name that Claude Code's keystroke syntax takes for a modifier, by the one written out.
const MODIFIERS: Readonly<Record<string, string>> = {
  ctrl: "ctrl",
  control: "ctrl",
  shift: "shift",
  alt: "alt",
  opt: "alt",
  option: "alt",
  meta: "alt",
  cmd: "cmd",
  command: "cmd",
  super: "cmd",
  win: "cmd",
};
const ORDER = ["ctrl", "shift", "alt", "cmd"];
const KEY_NAMES: Readonly<Record<string, string>> = { return: "enter", esc: "escape" };

// The keystroke as written out, so that two spellings of one keystroke bind it once. Claude Code
// ignores a binding whose modifier it doesn't know, and a chord, of keystrokes apart by spaces,
// takes more than one key press, so neither gives a keystroke.
function keystrokeOf(written: string): string | undefined {
  if (/\s/.test(written)) return undefined;
  const parts = written.toLowerCase().split("+");
  const key = parts.pop() ?? /* istanbul ignore next -- split gives one part at least */ "";
  if (key === "") return undefined;
  const modifiers = new Set<string>();
  for (const part of parts) {
    const modifier = Object.hasOwn(MODIFIERS, part) ? MODIFIERS[part] : undefined;
    if (modifier === undefined) return undefined;
    modifiers.add(modifier);
  }
  const named = Object.hasOwn(KEY_NAMES, key) ? KEY_NAMES[key] : key;
  return [...ORDER.filter((modifier) => modifiers.has(modifier)), named].join("+");
}

function chatBindingsOf(text: string, path: string): Array<[string, string | null]> {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch (error) {
    /* istanbul ignore if -- JSON.parse() throws SyntaxError alone */
    if (!(error instanceof SyntaxError)) throw error;
    throw new Refusal("wrong", `${path} isn't JSON: ${error.message}`);
  }
  const whole = `${path} must be a JSON object whose "bindings" is an array of blocks`;
  // A file with no "bindings", as the "{}" that stands for no file, changes no key.
  const Keybindings = JsonObject({ bindings: v.optional(v.array(v.unknown(), whole), []) }, whole);
  const found: Array<[string, string | null]> = [];
  parsed(Keybindings, file).bindings.forEach((each, index) => {
    const where = `${path}: bindings[${index}]`;
    const wrongBlock = `${where} must be an object whose "bindings" maps keystrokes to actions`;
    const block = parsed(
      JsonObject(
        { context: v.optional(v.unknown()), bindings: JsonRecord(wrongBlock) },
        wrongBlock,
      ),
      each,
    );
    if (block.context !== "Chat") return;
    for (const [written, given] of Object.entries(block.bindings)) {
      const action = parsed(
        v.nullable(v.string(`${where}.bindings["${written}"] must be an action's name or null`)),
        given,
      );
      const keystroke = keystrokeOf(written);
      if (keystroke !== undefined) found.push([keystroke, action]);
    }
  });
  return found;
}

export function settingsIn(from: {
  read: () => Preferences;
  keep: (preferences: Preferences) => void;
  fileSystem: Pick<FileSystem, "keybindings" | "keybindingsPath">;
}): UserSettings {
  const preferences = () => reading(from.read);
  return {
    preferences,
    change(change) {
      // null takes a preference away, and one left out of the change stays as it's kept.
      const next = preferencesOf(
        Object.fromEntries(
          Object.entries({ ...preferences(), ...change }).filter(([, value]) => value !== null),
        ),
      );
      keeping(() => from.keep(next));
      return next;
    },
    keys() {
      // Claude Code takes its defaults where the user has made no keybindings file.
      const text = from.fileSystem.keybindings() ?? "{}";
      // A key bound to any other action, or to null, no longer submits or inserts a newline.
      const actions = new Map<string, string | null>([
        ...DEFAULTS,
        ...chatBindingsOf(text, from.fileSystem.keybindingsPath),
      ]);
      const boundTo = (wanted: string) =>
        [...actions].filter(([, action]) => action === wanted).map(([keystroke]) => keystroke);
      return { submit: boundTo(SUBMIT), newline: boundTo(NEWLINE) };
    },
  };
}
