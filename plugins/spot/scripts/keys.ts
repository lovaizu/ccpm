// Which keys of the user's Claude Code submit a prompt and insert a newline, which the page's comment
// form takes as its own. The command table runs it as `bun scripts/keys.ts` in the session's working
// folder, with the command's parameters as JSON on its standard input, which it doesn't read, and
// takes what it writes to its standard output, as JSON, as the result.
//
// It writes `{ "submit": [...], "newline": [...] }`, each a keystroke such as "ctrl+j" whose
// modifiers are among ctrl, shift, alt, and cmd, in that order, and whose key is in lowercase.
// They're Claude Code's defaults, Enter to submit and Shift+Enter or Ctrl+J for a newline, as
// ~/.claude/keybindings.json changes them in its Chat context, where it does. Where the file isn't
// one that Claude Code reads, it writes why to its standard error and exits with 1.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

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

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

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

// Each binding of the Chat context, by its keystroke as written out and its action, or null where
// the file unbinds it, in the order of the file, a later one of a keystroke taking its place.
function chatBindingsOf(text: string): Array<[string, string | null]> {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch (error) {
    throw new Refusal(`${KEYBINDINGS} isn't JSON: ${(error as Error).message}`);
  }
  // A file with no "bindings", as the "{}" that stands for no file, changes no key.
  const blocks = isObject(file) ? (file.bindings ?? []) : undefined;
  if (!Array.isArray(blocks)) {
    throw new Refusal(
      `${KEYBINDINGS} must be a JSON object whose "bindings" is an array of blocks`,
    );
  }
  const found: Array<[string, string | null]> = [];
  blocks.forEach((block: unknown, index) => {
    const where = `${KEYBINDINGS}: bindings[${index}]`;
    if (!isObject(block) || !isObject(block.bindings)) {
      throw new Refusal(`${where} must be an object whose "bindings" maps keystrokes to actions`);
    }
    if (block.context !== "Chat") return;
    for (const [written, action] of Object.entries(block.bindings)) {
      if (action !== null && typeof action !== "string") {
        throw new Refusal(`${where}.bindings["${written}"] must be an action's name or null`);
      }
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
    if ((error as { code?: string }).code === "ENOENT") return "{}";
    throw error;
  }
}

function keysOf(text: string): { submit: string[]; newline: string[] } {
  // A key bound to any other action, or to null, no longer submits or inserts a newline.
  const actions = new Map<string, string | null>([...DEFAULTS, ...chatBindingsOf(text)]);
  const boundTo = (wanted: string) =>
    [...actions].filter(([, action]) => action === wanted).map(([keystroke]) => keystroke);
  return { submit: boundTo(SUBMIT), newline: boundTo(NEWLINE) };
}

try {
  console.log(JSON.stringify(keysOf(textOfKeybindings())));
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  console.error(`spot: keys: ${error.message}`);
  process.exit(1);
}
