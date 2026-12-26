// Which keys of the user's Claude Code submit a prompt and insert a newline, which the page's comment
// form takes as its own, as a script of hooks/commands.ts's table.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import * as v from "../packages/valibot.js";
import { hasCode, JsonObject, JsonRecord, parsed, WrongMessage } from "../contract/message";
import type { Keys } from "../contract/reads";

const KEYBINDINGS = join(homedir(), ".claude", "keybindings.json");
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
const KEYS: Readonly<Record<string, string>> = { return: "enter", esc: "escape" };

class Refusal extends Error {}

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
  const named = Object.hasOwn(KEYS, key) ? KEYS[key] : key;
  return [...ORDER.filter((modifier) => modifiers.has(modifier)), named].join("+");
}

const FILE = `${KEYBINDINGS} must be a JSON object whose "bindings" is an array of blocks`;

// A file with no "bindings", as the "{}" that stands for no file, changes no key.
const Keybindings = JsonObject({ bindings: v.optional(v.array(v.unknown(), FILE), []) }, FILE);

function blockOf(where: string) {
  const block = `${where} must be an object whose "bindings" maps keystrokes to actions`;
  return JsonObject({ context: v.optional(v.unknown()), bindings: JsonRecord(block) }, block);
}

function chatBindingsOf(text: string): Array<[string, string | null]> {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch (error) {
    /* istanbul ignore if -- JSON.parse() throws SyntaxError alone */
    if (!(error instanceof SyntaxError)) throw error;
    throw new Refusal(`${KEYBINDINGS} isn't JSON: ${error.message}`);
  }
  const found: Array<[string, string | null]> = [];
  parsed(Keybindings, file).bindings.forEach((each, index) => {
    const where = `${KEYBINDINGS}: bindings[${index}]`;
    const block = parsed(blockOf(where), each);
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

function textOfKeybindings(): string {
  try {
    return readFileSync(KEYBINDINGS, "utf8");
  } catch (error) {
    // Claude Code takes its defaults where the user has made no keybindings file.
    if (hasCode(error, "ENOENT")) return "{}";
    throw error;
  }
}

function keysOf(text: string): Keys {
  // A key bound to any other action, or to null, no longer submits or inserts a newline.
  const actions = new Map<string, string | null>([...DEFAULTS, ...chatBindingsOf(text)]);
  const boundTo = (wanted: string) =>
    [...actions].filter(([, action]) => action === wanted).map(([keystroke]) => keystroke);
  return { submit: boundTo(SUBMIT), newline: boundTo(NEWLINE) };
}

try {
  console.log(JSON.stringify(keysOf(textOfKeybindings())));
} catch (error) {
  if (!(error instanceof WrongMessage || error instanceof Refusal)) throw error;
  console.error(`spot: keys: ${error.message}`);
  process.exit(1);
}
