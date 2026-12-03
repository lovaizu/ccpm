// The golden path of spot's README, its Walkthrough, as the E2E test plays it: on tidy, the demo
// project that dev/spot/video/demo.sh makes, the user comments on lines 5-9 of README.md, replies
// "Fix it so." in that comment's thread, and resolves it. record.ts gets Claude Code's real replies
// to these, the double of the mod replays them, and golden-path.spec.ts sends them from the page.
import { join } from "node:path";
import { routeOf } from "../../../../plugins/spot/hooks/commands";

/** The folder of spot's plugin, whose server and scripts the test runs. */
export const PLUGIN = join(import.meta.dirname, "..", "..", "..", "..", "plugins", "spot");

/** The script that makes the demo project in the folder that it's given. */
export const DEMO = join(import.meta.dirname, "..", "..", "video", "demo.sh");

/** The file that the comment is on, and its lines, as the user picks them on the page. */
export const PLACE = { path: "README.md", start: 5, end: 9 } as const;

/**
 * A message that the user sends from the page: its `name` in the recording, the page's command for
 * it, and what the page sends with it, the place and what the user wrote.
 */
export type Message = {
  name: "comment" | "reply";
  command: "comment" | "reply";
  params: { path: string; start: number; end: number; comment: string };
};

/** The comment, then the reply in its thread, in the order the user sends them. */
export const MESSAGES: readonly Message[] = [
  {
    name: "comment",
    command: "comment",
    params: { ...PLACE, comment: "Which Python does tidy need? This section doesn't say." },
  },
  { name: "reply", command: "reply", params: { ...PLACE, comment: "Fix it so." } },
];

/** What a recorded prompt holds in place of the id of the command that it names. */
export const ID = "<id>";

/**
 * Gives the prompt that spot's mod submits for `message`, under the command's `id`, its parameters
 * as the server hands them to the mod.
 */
export function promptOf(
  message: { command: string; params: Record<string, unknown> },
  id: string,
) {
  const route = routeOf(message.command);
  if (route?.to !== "prompt") throw new Error(`spot's mod sends no prompt for ${message.command}`);
  return route.text(message.params, id);
}

/**
 * Each step of the case in order: what the user does on the page, `did`, and each Then that the
 * test checks, `then`, by its name, as golden-path.spec.ts takes them and its record keeps them.
 */
export const STEPS = [
  { kind: "did", name: "open the page" },
  { kind: "did", name: "open README.md" },
  { kind: "did", name: "show its source" },
  { kind: "did", name: "press line 5" },
  { kind: "did", name: "press line 9 with Shift" },
  { kind: "did", name: "write the comment and send it" },
  { kind: "then", name: "the comment's prompt names the file and the lines" },
  { kind: "then", name: "the answer shows in the comment's thread" },
  { kind: "did", name: "write the reply and send it" },
  { kind: "then", name: "the reply's prompt names the same file and lines" },
  { kind: "then", name: "the fixed file shows with no reload" },
  { kind: "then", name: "the reply's answer shows in the thread" },
  { kind: "did", name: "press Resolve" },
  { kind: "then", name: "Resolve takes the thread off the page" },
] as const;

/** The name of a step of the case. */
export type StepName = (typeof STEPS)[number]["name"];
