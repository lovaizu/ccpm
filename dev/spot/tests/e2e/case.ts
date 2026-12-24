import { join } from "node:path";
import type { Question } from "../../../../plugins/spot/server/choice";

export const PLUGIN = join(import.meta.dirname, "..", "..", "..", "..", "plugins", "spot");

const DEMO = join(import.meta.dirname, "..", "..", "video", "demo.sh");

export const PULL_REQUEST = join(import.meta.dirname, "pull-request.sh");

export const PLACE = { path: "README.md", start: 5, end: 9 } as const;

export type Message = {
  name: string;
  command: "comment" | "reply";
  params: {
    path?: string;
    start?: number;
    end?: number;
    side?: "old" | "new";
    diff?: true;
    // A function stands for a pick on the card that the reply's thread showed last, which the page
    // sends as the reply's text.
    comment: string | ((card: Question[]) => string);
  };
  to?: string;
  sent: "at once" | "once done";
};

type Step = { kind: "did" | "then"; name: string };

export type Case = {
  slug: string;
  title: string;
  project: string;
  messages: readonly Message[];
  steps: readonly Step[];
};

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
    { kind: "then", name: "the thread gains nothing to scroll while Doing's ring turns" },
    {
      kind: "then",
      name: "the state's line and the row under the reply field keep their heights from Doing to Done",
    },
    { kind: "then", name: "the comment's result shows in its thread, and the comment shows Done" },
    { kind: "then", name: "Stop keeps its place in the row, hidden, once Done" },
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

export const REMOVED = { path: "README.md", start: 10, end: 10, side: "old", diff: true } as const;
export const ADDED = { path: "README.md", start: 7, end: 7, side: "new", diff: true } as const;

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

// The report gives the cases in this order.
export const CASES: readonly Case[] = [GOLDEN_PATH, QUESTION, PR_DIFF, PR_RENDERED, LANE_WIDTH];

export function caseOf(title: string): Case {
  const found = CASES.find((each) => each.title === title);
  if (found === undefined) throw new Error(`no case of the E2E test is titled ${title}`);
  return found;
}

export type StepName =
  | (typeof GOLDEN_PATH.steps)[number]["name"]
  | (typeof QUESTION.steps)[number]["name"]
  | (typeof PR_DIFF.steps)[number]["name"]
  | (typeof LANE_WIDTH.steps)[number]["name"];
