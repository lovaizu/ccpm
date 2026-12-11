// The threads on README.md that the tests of the lane and of its cards show, as the server tells
// them.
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
