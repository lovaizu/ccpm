import { join } from "node:path";
import type { Question } from "../../../../plugins/spot/contract/thread";

export const PLUGIN = join(import.meta.dirname, "..", "..", "..", "..", "plugins", "spot");

const DEMO = join(import.meta.dirname, "..", "..", "video", "demo.sh");

export const PULL_REQUEST = join(import.meta.dirname, "pull-request.sh");

export const KINDS = join(import.meta.dirname, "kinds.sh");

export const VIDEO_PULL_REQUEST = join(import.meta.dirname, "..", "..", "video", "pull-request.sh");

const LONG = join(import.meta.dirname, "long.sh");

export const SLIDES_PULL_REQUEST = join(import.meta.dirname, "slides-pull-request.sh");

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
    text?: string;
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

const OPEN_SOURCE_STEPS = [
  { kind: "did", name: "open the page" },
  { kind: "did", name: "open README.md" },
  { kind: "did", name: "show its source" },
] as const;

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
    ...OPEN_SOURCE_STEPS,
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
    "Given tidy with no file open, when the user asks Claude Code a question, replies in its thread, and clears the comments, then each step shows on the page",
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
    { kind: "did", name: "press Clear comments and agree" },
    { kind: "then", name: "Clear comments takes the thread off the page" },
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

export const PR_HTML = {
  slug: "pr-diff-html",
  title:
    "Given tidy on a pull request that changes its slides, when the user opens docs/slides.html's diff in PR mode, comments on the marked paragraph, goes from the header to the change on a slide that doesn't show, comments on it, and turns to Source for the change that the page can't show, then each slide marks its changed part, each comment carries its lines on the new side, and each thread sits beside its lines in the source",
  project: SLIDES_PULL_REQUEST,
  messages: [
    {
      name: "marked paragraph's comment",
      command: "comment",
      params: {
        path: "docs/slides.html",
        side: "new",
        diff: true,
        comment: "Say which files these are.",
      },
      sent: "at once",
    },
    {
      name: "gone-to commands' comment",
      command: "comment",
      params: {
        path: "docs/slides.html",
        side: "new",
        diff: true,
        comment: "Do readers need pipx first?",
      },
      sent: "at once",
    },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "switch to PR" },
    { kind: "did", name: "open docs/slides.html's diff" },
    { kind: "then", name: "the first slide shows with its changed paragraph alone marked" },
    { kind: "did", name: "press Point" },
    { kind: "did", name: "pick the marked paragraph" },
    { kind: "did", name: "write the comment on the marked paragraph and send it" },
    {
      kind: "then",
      name: "the comment carries the paragraph's line on the new side, and shows Doing",
    },
    { kind: "did", name: "go to the first change from the header" },
    { kind: "did", name: "go to the next change from the header" },
    { kind: "then", name: "the last slide shows with its changed commands alone marked" },
    { kind: "did", name: "press Point again" },
    { kind: "did", name: "pick the marked commands" },
    { kind: "did", name: "write the comment on the marked commands and send it" },
    {
      kind: "then",
      name: "the second comment carries the commands' lines on the new side, and waits",
    },
    { kind: "then", name: "the header tells of one change that shows only in Source" },
    { kind: "did", name: "turn to Source from the header" },
    {
      kind: "then",
      name: "the source's diff shows the changed style, with each thread beside its lines",
    },
  ],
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

export const HTML_FILE = {
  slug: "html-file",
  title:
    "Given tidy's slides open, when the user presses Point, picks the first slide's paragraph, comments, and then presses Stop, then the thread names the paragraph's line and shows Doing, and then says that the work was stopped",
  project: KINDS,
  messages: [
    {
      name: "slide's comment",
      command: "comment",
      params: { path: "docs/slides.html", comment: "Say what tidy is in this line." },
      sent: "at once",
    },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "open docs/slides.html" },
    { kind: "did", name: "press Point" },
    { kind: "did", name: "pick the first slide's paragraph" },
    { kind: "did", name: "write the comment and send it" },
    { kind: "then", name: "the thread names the paragraph's line, and the comment shows Doing" },
    { kind: "did", name: "press Stop" },
    { kind: "then", name: "the thread says that the work was stopped" },
  ],
} as const satisfies Case;

export const JSON_FILE = {
  slug: "json-file",
  title:
    "Given tidy with docs/options.json, an object that holds a list, when the user opens it and comments on a value in the list, then the file shows as headings and lists, and the comment sent names the value's line and its JSON path",
  project: KINDS,
  messages: [
    {
      name: "value's comment",
      command: "comment",
      params: { path: "docs/options.json", comment: "Say which lines these are." },
      sent: "at once",
    },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "open docs/options.json" },
    { kind: "then", name: "the file shows as headings and lists" },
    { kind: "did", name: "press a value in the list" },
    { kind: "did", name: "write the comment and send it" },
    { kind: "then", name: "the comment sent names the value's line and its JSON path" },
  ],
} as const satisfies Case;

export const TRANSLATION = {
  slug: "translation",
  title:
    "Given a page in English and docs/design.md in Japanese, when the user presses Translate, then turns it off and on again, then each block shows in English, then as written, then in English with no new command sent",
  project: KINDS,
  messages: [],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "open docs/design.md" },
    { kind: "did", name: "press Translate" },
    { kind: "then", name: "each block shows in English" },
    { kind: "did", name: "turn Translate off" },
    { kind: "then", name: "each block shows as written" },
    { kind: "did", name: "turn Translate on again" },
    { kind: "then", name: "each block shows in English with no new command sent" },
  ],
} as const satisfies Case;

export const CARDS = {
  slug: "cards",
  title:
    "Given tidy on a pull request that adds --tabs, when the user comments on a paragraph of README.md as rendered, picks the recommended option on the card, then comments on the last slide's commands and allows the permission card, then the reply names the option and the fix shows in the file, and the second card ends as allowed with the slide's fix",
  project: VIDEO_PULL_REQUEST,
  messages: [
    {
      name: "python",
      command: "comment",
      params: {
        path: "README.md",
        start: 7,
        end: 7,
        comment: "Say here which Python tidy needs.",
      },
      sent: "at once",
    },
    {
      name: "pick",
      command: "reply",
      params: { comment: "3.11 or later" },
      to: "python",
      sent: "once done",
    },
    {
      name: "slides",
      command: "comment",
      params: {
        path: "docs/slides.html",
        start: 31,
        end: 32,
        comment: "Show the --check run here too.",
      },
      sent: "at once",
    },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "open README.md" },
    { kind: "did", name: "press the paragraph on line 7" },
    { kind: "did", name: "write the comment and send it" },
    { kind: "then", name: "the card shows in the thread with its recommended option" },
    { kind: "did", name: "pick the recommended option and send it" },
    { kind: "then", name: "the reply names the option, and shows Done" },
    { kind: "then", name: "the fix shows in README.md" },
    { kind: "did", name: "open docs/slides.html" },
    { kind: "did", name: "show its source" },
    { kind: "did", name: "press lines 31-32" },
    { kind: "did", name: "write the comment on the slide and send it" },
    { kind: "then", name: "the permission card shows in the slide's thread" },
    { kind: "did", name: "press Allow" },
    { kind: "then", name: "the permission card ends as allowed" },
    { kind: "then", name: "the slide's fix shows" },
  ],
} as const satisfies Case;

export const RETURN = {
  slug: "return",
  title:
    "Given README.md shown as source with an open thread whose work runs, when the server stops and starts on the same port and the user opens the address in a new tab, then the first page links again and shows the comment and the worker's message still Doing, the new tab shows them on the same file as source, and the work ends as Done",
  project: KINDS,
  messages: [CARDS.messages[0]],
  steps: [
    ...OPEN_SOURCE_STEPS,
    { kind: "did", name: "press line 7" },
    { kind: "did", name: "write the comment and send it" },
    { kind: "then", name: "the comment shows Doing, with its worker's first word in its thread" },
    { kind: "did", name: "stop the server and start it on the same port" },
    {
      kind: "then",
      name: "the first page links again and shows the comment and the worker's message, still Doing",
    },
    { kind: "did", name: "open the address in a new tab" },
    {
      kind: "then",
      name: "the new tab shows the same file as source with the comment and the worker's message, still Doing",
    },
    { kind: "then", name: "the work ends in the new tab, and shows Done" },
  ],
} as const satisfies Case;

export const DRAFT = {
  slug: "draft",
  title:
    "Given a comment half written on README.md, when the user opens src/tidy/cli.py, comes back, and opens the form again, then sends it while .spot/ can't be written and again once it can, then the text is there, the form keeps it and says why with no thread, and then its thread shows",
  project: DEMO,
  messages: [
    {
      name: "draft's comment",
      command: "comment",
      params: { path: "README.md", start: 7, end: 7, comment: "Which shell is this for?" },
      sent: "at once",
    },
  ],
  steps: [
    ...OPEN_SOURCE_STEPS,
    { kind: "did", name: "press line 7" },
    { kind: "did", name: "write half the comment" },
    { kind: "did", name: "open src/tidy/cli.py" },
    { kind: "did", name: "open README.md again" },
    { kind: "did", name: "press line 7 again" },
    { kind: "then", name: "the form holds the text" },
    { kind: "did", name: "make .spot/ unwritable and send it" },
    { kind: "then", name: "the form keeps the text and says why, and no thread shows" },
    { kind: "did", name: "make .spot/ writable and send it again" },
    { kind: "then", name: "the comment's thread shows" },
  ],
} as const satisfies Case;

export const GUIDE = "docs/guide.md";
export const LOW_LINE = 29;
export const FAR_ROW = 96;
export const FAR_ROW_TEXT = "Trailing spaces in .rs files are trimmed";
export const INTRO_LINE = 3;
export const TITLE_LINE = 1;
export const READ_TEXT = "Does tidy follow links? It trims the file that a link points at.";

export const STAYS = {
  slug: "stays",
  title:
    "Given a long guide with a long table, when the user comments on a line near the window's bottom and on text selected far down the table, and then asks, rendered and as source, for a section above what they read on, then each form's field is in the window, also as the comment and the answer grow, the file doesn't scroll from a form's opening to the answer, and the line read stays as the lines are added above it",
  project: LONG,
  messages: [
    {
      name: "low line's comment",
      command: "comment",
      params: {
        path: GUIDE,
        start: LOW_LINE,
        end: LOW_LINE,
        comment: "What does this look like in Vim?",
      },
      sent: "at once",
    },
    {
      name: "far row's comment",
      command: "comment",
      params: {
        path: GUIDE,
        start: FAR_ROW,
        end: FAR_ROW,
        text: FAR_ROW_TEXT,
        comment: "Are the blank lines at the end of these files trimmed too?",
      },
      sent: "once done",
    },
    {
      name: "rendered change's comment",
      command: "comment",
      params: {
        path: GUIDE,
        start: INTRO_LINE,
        end: INTRO_LINE,
        comment:
          'Add a section titled "At a glance" above "Before you start", with three bullet points that sum up this guide. Fix it so.',
      },
      sent: "once done",
    },
    {
      name: "source change's comment",
      command: "comment",
      params: {
        path: GUIDE,
        start: TITLE_LINE,
        end: TITLE_LINE,
        comment:
          'Add a section titled "Try it first" above "Before you start" that says how to see what tidy would change before it writes. Fix it so.',
      },
      sent: "once done",
    },
  ],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "open docs/guide.md" },
    { kind: "did", name: "scroll line 29 to near the window's bottom" },
    { kind: "did", name: "press line 29" },
    { kind: "then", name: "the field of the form on line 29 is in the window" },
    { kind: "did", name: "write nine lines in the form on line 29" },
    { kind: "then", name: "the field of the form on line 29 is in the window with its nine lines" },
    { kind: "did", name: "write the comment on line 29 and send it" },
    { kind: "then", name: "line 29 is where it was from its form's opening to its answer" },
    { kind: "then", name: "the thread on line 29 is in the window with its answer" },
    { kind: "did", name: "scroll the table's row on line 96 to near the window's bottom" },
    { kind: "did", name: "select the row's text" },
    { kind: "then", name: "the field of the form on line 96 is in the window" },
    { kind: "did", name: "write the comment on line 96 and send it" },
    { kind: "then", name: "line 96 is where it was from its form's opening to its answer" },
    { kind: "did", name: "press line 3" },
    { kind: "did", name: "write the comment on line 3 and send it" },
    { kind: "did", name: "scroll down to read the answer about links" },
    { kind: "then", name: "the line read stays as lines are added above it, rendered" },
    { kind: "did", name: "show the guide's source" },
    { kind: "did", name: "press line 1" },
    { kind: "did", name: "write the comment on line 1 and send it" },
    { kind: "did", name: "scroll down the source to read the answer about links" },
    { kind: "then", name: "the line read stays as lines are added above it, as source" },
  ],
} as const satisfies Case;

export const SCREEN_NAMES = [
  "no file open",
  "README.md rendered",
  "README.md as source",
  "README.md as source with the comment form",
  "README.md's diff, rendered",
  "README.md's diff as source",
  "docs/slides.html",
  "docs/options.json",
  "docs/design.md translated",
] as const;
export type ScreenName = (typeof SCREEN_NAMES)[number];

export const LAYOUT = {
  slug: "layout",
  title:
    "Given each main screen at 1280 pixels, when it's drawn, then its parts, headers, and cards don't overlap, and a rendered file keeps its width for text",
  project: KINDS,
  messages: [],
  steps: [
    { kind: "did", name: "open the page" },
    { kind: "did", name: "open a thread on each screen" },
    ...SCREEN_NAMES.map((screen) => ({
      kind: "then" as const,
      name: `at 1280 pixels, ${screen} holds its layout` as const,
    })),
  ],
} satisfies Case;

export const CASES: readonly Case[] = [
  GOLDEN_PATH,
  QUESTION,
  PR_DIFF,
  PR_RENDERED,
  LANE_WIDTH,
  HTML_FILE,
  PR_HTML,
  JSON_FILE,
  TRANSLATION,
  CARDS,
  RETURN,
  LAYOUT,
  DRAFT,
  STAYS,
];

export function caseOf(title: string): Case {
  const found = CASES.find((each) => each.title === title);
  if (found === undefined) throw new Error(`no case of the E2E test is titled ${title}`);
  return found;
}

export type StepName =
  | (typeof GOLDEN_PATH.steps)[number]["name"]
  | (typeof QUESTION.steps)[number]["name"]
  | (typeof PR_DIFF.steps)[number]["name"]
  | (typeof PR_HTML.steps)[number]["name"]
  | (typeof LANE_WIDTH.steps)[number]["name"]
  | (typeof HTML_FILE.steps)[number]["name"]
  | (typeof JSON_FILE.steps)[number]["name"]
  | (typeof TRANSLATION.steps)[number]["name"]
  | (typeof CARDS.steps)[number]["name"]
  | (typeof RETURN.steps)[number]["name"]
  | (typeof LAYOUT.steps)[number]["name"]
  | (typeof DRAFT.steps)[number]["name"]
  | (typeof STAYS.steps)[number]["name"];
