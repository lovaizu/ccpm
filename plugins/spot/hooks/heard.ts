// Which of what was said on spot's page each thread's worker has heard, so that each thing said
// reaches it once.
import type { Talk } from "./review";

export class Heard {
  #keys = new Map<string, Set<string>>();

  #cut(thread: string, review: Talk[]): Talk[] {
    const heard = this.#keys.get(thread) ?? new Set();
    const cut = review.map(({ thread: each, spoken }) => ({
      thread: each,
      spoken: spoken.filter(({ key }) => !heard.has(key)),
    }));
    for (const { spoken } of cut) for (const { key } of spoken) heard.add(key);
    this.#keys.set(thread, heard);
    return cut;
  }

  /**
   * A worker that starts on `thread` hears the whole review but what it's given apart, `asked`, its
   * own comment, and so does one started again on the thread.
   */
  first(thread: string, review: Talk[], asked: string): Talk[] {
    this.#keys.set(thread, new Set([asked]));
    return this.#cut(thread, review);
  }

  /** Its own thread's talk the worker hears as it goes on. */
  since(thread: string, review: Talk[]): Talk[] {
    return this.#cut(
      thread,
      review.filter((talk) => talk.thread.id !== thread),
    );
  }
}
