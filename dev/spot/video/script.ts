// The comments and the reply of the walkthrough video, in the order the video sends them, each as
// spot's page sends it, and when: the comments that the video sends without waiting go at once.
import type { Message } from "../tests/e2e/case";

export const SCRIPT: Message[] = [
  {
    name: "python",
    command: "comment",
    params: {
      path: "README.md",
      start: 7,
      end: 7,
      comment: "Which Python does tidy need? The README doesn't say.",
    },
    sent: "at once",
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
    sent: "at once",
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
    sent: "at once",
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
    sent: "once done",
  },
  {
    name: "fix",
    command: "reply",
    params: { comment: "Fix it so." },
    to: "python",
    sent: "once done",
  },
];
