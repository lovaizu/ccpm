// Which comment or reply of the page goes to a worker now, and which worker each thread and each
// work belongs to: one at a time on each file, in the order they came, as two workers that change
// one file at once may write over each other's change, and at once across files.

/**
 * A comment or reply that a worker takes: `id`, its command's; `thread`, the id of its thread;
 * `path`, its file from the repository's top, left out for one on no file.
 */
export type Work = { id: string; thread: string; path?: string };

/** The works of the page's comments and replies, and the workers that took them. */
export class Workers<T extends Work> {
  // The works that wait on each file, by the file's queue; a file has a queue while a work runs on
  // it.
  #queues = new Map<string, T[]>();
  #working = new Map<string, T>();
  #agents = new Map<string, string>();

  // A thread on no file waits only on itself, as its replies go to one worker.
  #queueOf(work: T): string {
    return work.path === undefined ? `thread ${work.thread}` : `file ${work.path}`;
  }

  /**
   * Gives true, counting `work` as the one that runs on its file, where none runs there; else
   * holds it behind each work that waits there, and gives false.
   */
  take(work: T): boolean {
    const waiting = this.#queues.get(this.#queueOf(work));
    if (waiting === undefined) {
      this.#queues.set(this.#queueOf(work), []);
      return true;
    }
    waiting.push(work);
    return false;
  }

  /**
   * Counts `agentId` as the worker that works on `work`, which runs, and as the worker of its
   * thread, in place of one before it.
   */
  started(work: T, agentId: string): void {
    this.#working.set(agentId, work);
    this.#agents.set(work.thread, agentId);
  }

  /**
   * Gives the work that the worker `agentId` works on now, or undefined where it works on none or
   * `agentId` is undefined, as for the main loop.
   */
  workOf(agentId: string | undefined): T | undefined {
    return agentId === undefined ? undefined : this.#working.get(agentId);
  }

  /** Gives the worker of the thread `thread`, or undefined where none started on it. */
  agentOf(thread: string): string | undefined {
    return this.#agents.get(thread);
  }

  /**
   * Gives the worker of each running work whose id is in `ids`, in the order they started, [] where
   * none.
   */
  agentsOn(ids: readonly string[]): string[] {
    return [...this.#working].filter(([, work]) => ids.includes(work.id)).map(([agent]) => agent);
  }

  /**
   * Ends `work`, which runs, so that its worker works on nothing, and gives the work that waited
   * longest on its file, counted as the one that runs now, or undefined where none waits.
   */
  end(work: T): T | undefined {
    for (const [agent, each] of this.#working) {
      if (each === work) this.#working.delete(agent);
    }
    const key = this.#queueOf(work);
    const next = (this.#queues.get(key) as T[]).shift();
    if (next === undefined) this.#queues.delete(key);
    return next;
  }

  /**
   * Takes each waiting work whose id is in `ids` out of its queue, and gives them, in the order of
   * their queues and each queue's order, [] where none waits; leaves each running work as it is.
   */
  drop(ids: readonly string[]): T[] {
    const dropped: T[] = [];
    for (const [key, waiting] of this.#queues) {
      dropped.push(...waiting.filter((work) => ids.includes(work.id)));
      this.#queues.set(
        key,
        waiting.filter((work) => !ids.includes(work.id)),
      );
    }
    return dropped;
  }
}
