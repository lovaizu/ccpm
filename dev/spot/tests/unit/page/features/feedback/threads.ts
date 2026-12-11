// The threads on README.md that the tests of the lane and of its cards show.
import type { Thread } from "../../../../../src/state/feedback";

/** The thread `id` on line `line` of README.md, whose comment `comment` a worker is doing. */
export function askedOn(line: number, id: string, comment: string): Thread {
  return {
    id,
    path: "README.md",
    lines: { start: line, end: line },
    exchanges: [{ id, comment, state: "doing" }],
  };
}

/** `thread` with its comment done, its worker having written `text` under the id `message`. */
export function answered(thread: Thread, text: string, message = `${thread.id}-m1`): Thread {
  return {
    ...thread,
    exchanges: [{ ...thread.exchanges[0]!, state: "done", messages: [{ id: message, text }] }],
  };
}
