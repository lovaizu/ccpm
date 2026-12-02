// The comments and the reply of the walkthrough video, in the order the video sends them, and the
// prompt that spot sends for each, as its mod writes it.
import { routeOf } from "../../../plugins/spot/hooks/commands";

/**
 * A comment or a reply of the video: its `name`, what spot's page sends with it, the file, its
 * lines, the cell of a table where it's on one, and what the user wrote, and whether it comes while
 * Claude Code is busy with the one before, as the video sends it without waiting.
 */
export type Step = {
  name: string;
  command: "comment" | "reply";
  params: Record<string, unknown>;
  whileBusy?: boolean;
};

export const SCRIPT: Step[] = [
  {
    name: "python",
    command: "comment",
    params: {
      path: "README.md",
      start: 7,
      end: 7,
      comment: "Which Python does tidy need? The README doesn't say.",
    },
  },
  {
    name: "folder",
    command: "comment",
    params: {
      path: "README.md",
      start: 18,
      end: 18,
      comment: "Does this work on a whole folder too?",
    },
    whileBusy: true,
  },
  {
    name: "tabs",
    command: "comment",
    params: {
      path: "README.md",
      start: 26,
      end: 26,
      cell: {
        column: 2,
        header: "What it does",
        text: "Turns the tabs at the start of each line into four spaces",
      },
      comment: "Does it touch tabs in the middle of a line too?",
    },
    whileBusy: true,
  },
  {
    name: "read",
    command: "comment",
    params: {
      path: "src/tidy/cli.py",
      start: 60,
      end: 60,
      comment: "Why read the whole file at once?",
    },
  },
  {
    name: "fix",
    command: "reply",
    params: { path: "README.md", start: 7, end: 7, comment: "Fix it so." },
  },
];

/** Gives the prompt that spot sends for `step`, under the command's `id`. */
export function promptOf(step: Step, id: string): string {
  const route = routeOf(step.command);
  if (route?.to !== "prompt") throw new Error(`spot sends no prompt for ${step.command}`);
  return route.text(step.params, id);
}
