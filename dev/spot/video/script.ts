// The walkthrough video's comments and replies, each as spot's page sends it.
import { NOTHING, replyOf, withOption } from "../src/features/feedback/choices";
import type { Message } from "../tests/e2e/case";

export const SCRIPT: Message[] = [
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
    name: "read",
    command: "comment",
    params: {
      path: "src/tidy/cli.py",
      start: 60,
      end: 60,
      comment: "Why read the whole file at once?",
    },
    sent: "at once",
  },
  {
    name: "pick",
    command: "reply",
    params: {
      // The card has no "I don't know" picked, so its words never go.
      comment: (card) =>
        replyOf(
          card,
          card.map((question) => withOption(question, NOTHING, question.recommended)),
          "",
        ) ?? "",
    },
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
  {
    name: "diff",
    command: "comment",
    params: {
      path: "src/tidy/cli.py",
      start: 7,
      end: 7,
      side: "new",
      diff: true,
      comment: "Why four spaces?",
    },
    sent: "at once",
  },
];
