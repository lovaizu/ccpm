// The cases that the E2E test plays, on tidy, the demo project that dev/spot/video/demo.sh makes,
// each a use of spot's README. record.ts records real runs of spot's workers on each case's
// messages, the double of the mod replays them, and each case's spec sends them from the page.
import { join } from "node:path";

/** The folder of spot's plugin, whose server and scripts the test runs. */
export const PLUGIN = join(import.meta.dirname, "..", "..", "..", "..", "plugins", "spot");

const DEMO = join(import.meta.dirname, "..", "..", "video", "demo.sh");

/** The script that makes the demo project on the branch of a pull request, with its origin. */
export const PULL_REQUEST = join(import.meta.dirname, "pull-request.sh");

/** The file that the golden path's comment is on, and its lines, as the user picks them. */
export const PLACE = { path: "README.md", start: 5, end: 9 } as const;

/**
 * A message that the user sends from the page, as the page sends it: a `comment`, on no file where
 * its parameters name none, or a `reply` in the thread of the message named `to`. `sent` says when
 * the user sends it: at once after the message before, or once the work on each message before is
 * done, as the user reads the result first.
 */
export type Message = {
  name: string;
  command: "comment" | "reply";
  params: {
    path?: string;
    start?: number;
    end?: number;
    side?: "old" | "new";
    diff?: true;
    cell?: { column: number; header: string; text: string };
    comment: string;
  };
  to?: string;
  sent: "at once" | "once done";
};

type Step = { kind: "did" | "then"; name: string };

/**
 * A case: its `slug`, which names its recording, its `title`, the title of its spec's test, which
 * each run's run.json keeps, `project`, the script that makes its demo project, DEMO or
 * PULL_REQUEST, the messages that the user sends in order, and each step in order, as the spec
 * takes them and its record keeps them.
 */
export type Case = {
  slug: string;
  title: string;
  project: string;
  messages: readonly Message[];
  steps: readonly Step[];
};

/** The golden path: the comment, then the reply in its thread, and Resolve. */
export const GOLDEN_PATH = {
  slug: "golden-path",
  title:
    "Given tidy's README, when the user comments on lines 5-9, replies Fix it so., and resolves the thread, then each step shows on the page",
  project: DEMO,
  messages: [
    {
      name: "comment",
      command: "comment",
      params: { ...PLACE, comment: "Which Python does tidy need? This section doesn't say." },
      sent: "at once",
    },
    {
      name: "reply",
      command: "reply",
      params: { comment: "Fix it so." },
      to: "comment",
      sent: "once done",
    },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "open README.md" },
    { kind: "did", name: "show its source" },
    { kind: "did", name: "press line 5" },
    { kind: "did", name: "press line 9 with Shift" },
    { kind: "did", name: "write the comment and send it" },
    { kind: "then", name: "the comment shows Doing, with its worker's first word in its thread" },
    { kind: "then", name: "the comment's result shows in its thread, and the comment shows Done" },
    { kind: "did", name: "write the reply and send it" },
    { kind: "then", name: "the reply goes to the worker of its thread" },
    {
      kind: "then",
      name: "the reply's first word and result show in the thread, and the reply shows Done",
    },
    { kind: "then", name: "the fixed file shows with no reload" },
    { kind: "did", name: "press Resolve" },
    { kind: "then", name: "Resolve takes the thread off the page" },
  ],
} as const satisfies Case;

/** The question: asked with no file open, then a short reply in its thread. */
export const QUESTION = {
  slug: "question",
  title:
    "Given tidy with no file open, when the user asks Claude Code a question and replies in its thread, then each step shows on the page",
  project: DEMO,
  messages: [
    {
      name: "question",
      command: "comment",
      params: { comment: "Can tidy trim every file in a folder at once?" },
      sent: "at once",
    },
    {
      name: "question's reply",
      command: "reply",
      params: { comment: "And with --check?" },
      to: "question",
      sent: "once done",
    },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "press Ask Claude Code" },
    { kind: "did", name: "write the question and send it" },
    {
      kind: "then",
      name: "the question's first word and result show in its thread, and the question shows Done",
    },
    { kind: "did", name: "write the reply and send it" },
    { kind: "then", name: "the reply goes to the worker of the question's thread" },
    {
      kind: "then",
      name: "the reply's first word and result show in the question's thread, and the reply shows Done",
    },
  ],
} as const satisfies Case;

/**
 * The lines of README.md's diff that the pull request's comments are on: the removed line 10 of the
 * old side, `pip install tidy`, and the added line 7 of the new side, which says why pipx.
 */
export const REMOVED = { path: "README.md", start: 10, end: 10, side: "old", diff: true } as const;
export const ADDED = { path: "README.md", start: 7, end: 7, side: "new", diff: true } as const;

/**
 * The pull request's diff: a comment on a removed line, then at once one on an added line of the
 * same file that asks a fix, which waits for the first.
 */
export const PR_DIFF = {
  slug: "pr-diff",
  title:
    "Given tidy on a pull request that installs it with pipx, when the user opens README.md's diff in PR mode, shows its source, and comments on a removed line and at once on an added line, then each thread sits beside its line, the second waits for the first, and the fix shows in the diff",
  project: PULL_REQUEST,
  messages: [
    {
      name: "removed line's comment",
      command: "comment",
      params: { ...REMOVED, comment: "Does pip install tidy still work?" },
      sent: "at once",
    },
    {
      name: "added line's comment",
      command: "comment",
      params: { ...ADDED, comment: "Say here that tidy needs Python 3.11 or later. Fix it so." },
      sent: "at once",
    },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "switch to PR" },
    { kind: "did", name: "open README.md's diff" },
    { kind: "did", name: "show its source" },
    { kind: "did", name: "press the removed line 10" },
    { kind: "did", name: "write the comment on the removed line and send it" },
    {
      kind: "then",
      name: "the removed line's comment shows Doing, with its worker's first word, in the thread beside the line",
    },
    { kind: "did", name: "press the added line 7" },
    { kind: "did", name: "write the comment on the added line and send it" },
    {
      kind: "then",
      name: "the added line's comment shows Waiting beside its line, while the removed line's folded row shows Doing",
    },
    {
      kind: "then",
      name: "the added line's comment shows its first word and result beside its line, and Done",
    },
    { kind: "then", name: "the fix shows in the diff with no reload" },
    { kind: "did", name: "open the removed line's thread" },
    {
      kind: "then",
      name: "the removed line's comment shows its result beside its line, and Done",
    },
  ],
} as const satisfies Case;

/**
 * The rendered diff: the pull request's diff as it opens, rendered, its messages the same, so that
 * it replays the same record, each line pressed in the block that holds it.
 */
export const PR_RENDERED = {
  slug: "pr-diff-rendered",
  title:
    "Given tidy on a pull request that installs it with pipx, when the user opens README.md's diff in PR mode, rendered, and comments on a removed block and at once on an added block, then each thread sits beside its block, the second waits for the first, and the fix shows in the rendered diff",
  project: PULL_REQUEST,
  messages: PR_DIFF.messages,
  steps: PR_DIFF.steps.filter((step) => step.name !== "show its source"),
} as const satisfies Case;

export const LANE_WIDTH = {
  slug: "lane-width",
  title:
    "Given tidy's README with the file list kept at a width, and the window made wider after, when the user drags the border of the lane of threads, then the lane takes the width that the border shows and keeps it once the drag ends",
  project: DEMO,
  messages: [],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "open README.md" },
    { kind: "did", name: "drag the file list's border right" },
    { kind: "did", name: "widen the window" },
    { kind: "did", name: "drag the lane's border left, holding it" },
    { kind: "then", name: "the lane takes the width that the border shows during the drag" },
    { kind: "did", name: "release the lane's border" },
    { kind: "then", name: "the lane keeps that width once the drag ends" },
  ],
} as const satisfies Case;

/** Each case, in the order the report gives them. */
export const CASES: readonly Case[] = [GOLDEN_PATH, QUESTION, PR_DIFF, PR_RENDERED, LANE_WIDTH];

/** Gives the case whose spec's test bears the title `title`. */
export function caseOf(title: string): Case {
  const found = CASES.find((each) => each.title === title);
  if (found === undefined) throw new Error(`no case of the E2E test is titled ${title}`);
  return found;
}

/** The name of a step of a case. */
export type StepName =
  | (typeof GOLDEN_PATH.steps)[number]["name"]
  | (typeof QUESTION.steps)[number]["name"]
  | (typeof PR_DIFF.steps)[number]["name"]
  | (typeof LANE_WIDTH.steps)[number]["name"];
