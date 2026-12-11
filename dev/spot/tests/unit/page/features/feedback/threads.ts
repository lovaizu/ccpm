// The threads on README.md that the tests of the lane and of its cards show.
import type { Thread } from "../../../../../src/state/feedback";

/** The thread `id` on line `line` of README.md, whose comment `comment` Claude Code is answering. */
export function askedOn(line: number, id: string, comment: string): Thread {
  return {
    id,
    path: "README.md",
    lines: { start: line, end: line },
    exchanges: [{ id, comment, progress: "running" }],
  };
}

/** `thread` with its comment answered by `answer`. */
export function answered(thread: Thread, answer: string): Thread {
  return { ...thread, exchanges: [{ ...thread.exchanges[0]!, progress: undefined, answer }] };
}

/**
 * The thread `t1` on line 1 of README.md whose comment was handed on, then taken up again twice,
 * its text said first with it and every later one below the answered reply `r1`.
 */
export function takenUpTwice(): Thread {
  return {
    id: "t1",
    path: "README.md",
    lines: { start: 1, end: 1 },
    exchanges: [
      {
        id: "t1",
        comment: "Why?",
        said: [{ text: "Handed on." }, { text: "First.", at: { after: "r1", nth: 2 } }],
        handoff: "Second.",
        handoffAt: { after: "r1", nth: 3 },
        answer: "Third.",
        endingAt: { after: "r1", nth: 4 },
      },
      { id: "r1", comment: "Yet?", answer: "Not yet.", endingAt: { after: "r1", nth: 1 } },
    ],
  };
}
