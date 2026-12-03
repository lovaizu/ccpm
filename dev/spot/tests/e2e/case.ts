// The cases that the E2E test plays, on tidy, the demo project that dev/spot/video/demo.sh makes.
// The golden path is the one of spot's README, its Walkthrough: the user comments on lines 5-9 of
// README.md, replies "Fix it so." in that comment's thread, and resolves it. The question is the
// one of spot's README that comes before a file is open: the user asks Claude Code a question with
// no file open, and replies in its thread. record.ts gets Claude Code's real replies to each case's
// messages, the double of the mod replays them, and each case's spec sends them from the page.
import { join } from "node:path";
import { routeOf } from "../../../../plugins/spot/hooks/commands";

/** The folder of spot's plugin, whose server and scripts the test runs. */
export const PLUGIN = join(import.meta.dirname, "..", "..", "..", "..", "plugins", "spot");

/** The script that makes the demo project in the folder that it's given. */
export const DEMO = join(import.meta.dirname, "..", "..", "video", "demo.sh");

/** The file that the golden path's comment is on, and its lines, as the user picks them. */
export const PLACE = { path: "README.md", start: 5, end: 9 } as const;

/**
 * A message that the user sends from the page: its `name` in the recording, the page's command for
 * it, and what the page sends with it, the place, none for a question, and what the user wrote.
 */
type Message = {
  name: string;
  command: "comment" | "reply";
  params: { path?: string; start?: number; end?: number; comment: string };
};

/** A step of a case: what the user does on the page, `did`, or a Then that the test checks. */
type Step = { kind: "did" | "then"; name: string };

/**
 * A case: its `slug`, which names its recording, its `title`, the title of its spec's test, which
 * each run's run.json keeps, the messages that the user sends in order, and each step in order,
 * as the spec takes them and its record keeps them.
 */
export type Case = {
  slug: string;
  title: string;
  messages: readonly Message[];
  steps: readonly Step[];
};

/** The golden path: the comment, then the reply in its thread, and Resolve. */
export const GOLDEN_PATH = {
  slug: "golden-path",
  title:
    "Given tidy's README, when the user comments on lines 5-9, replies Fix it so., and resolves the thread, then each step shows on the page",
  messages: [
    {
      name: "comment",
      command: "comment",
      params: { ...PLACE, comment: "Which Python does tidy need? This section doesn't say." },
    },
    { name: "reply", command: "reply", params: { ...PLACE, comment: "Fix it so." } },
  ],
  steps: [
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
  ],
} as const satisfies Case;

/** The question: asked with no file open, then a short reply in its thread. */
export const QUESTION = {
  slug: "question",
  title:
    "Given tidy with no file open, when the user asks Claude Code a question and replies in its thread, then each step shows on the page",
  messages: [
    {
      name: "question",
      command: "comment",
      params: { comment: "Can tidy trim every file in a folder at once?" },
    },
    { name: "question's reply", command: "reply", params: { comment: "And with --check?" } },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "press Ask Claude Code" },
    { kind: "did", name: "write the question and send it" },
    { kind: "then", name: "the question's prompt names no file" },
    { kind: "then", name: "the answer shows in the question's thread" },
    { kind: "did", name: "write the reply and send it" },
    { kind: "then", name: "the reply's prompt holds the thread so far" },
    { kind: "then", name: "the reply's answer shows in the question's thread" },
  ],
} as const satisfies Case;

/** Each case, in the order the report gives them. */
export const CASES: readonly Case[] = [GOLDEN_PATH, QUESTION];

/** Gives the case whose spec's test bears the title `title`. */
export function caseOf(title: string): Case {
  const found = CASES.find((each) => each.title === title);
  if (found === undefined) throw new Error(`no case of the E2E test is titled ${title}`);
  return found;
}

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

/** The name of a step of a case. */
export type StepName =
  | (typeof GOLDEN_PATH.steps)[number]["name"]
  | (typeof QUESTION.steps)[number]["name"];
