// Which comment or reply of the page goes to a worker now, and which worker each thread and each
// work belongs to: one at a time on each file, in the order they came, as two workers that change
// one file at once may write over each other's change, and at once across files.

// `path` runs from the repository's top.
export type Work = { id: string; thread: string; path?: string };

export class Workers<T extends Work> {
  #queues = new Map<string, T[]>();
  #working = new Map<string, T>();
  #agents = new Map<string, string>();
  // Each work whose worker isn't known yet, and whether a stop came for it, so that a stop given
  // right after a comment is sent finds it.
  #starting = new Map<T, boolean>();

  // A thread on no file waits only on itself, as its replies go to one worker.
  #queueOf(work: T): string {
    return work.path === undefined ? `thread ${work.thread}` : `file ${work.path}`;
  }

  take(work: T): boolean {
    const key = this.#queueOf(work);
    const waiting = this.#queues.get(key);
    if (waiting === undefined) {
      this.#queues.set(key, []);
      this.#starting.set(work, false);
      return true;
    }
    waiting.push(work);
    return false;
  }

  started(work: T, agentId: string): void {
    this.#starting.delete(work);
    this.#working.set(agentId, work);
    this.#agents.set(work.thread, agentId);
  }

  isStopped(work: T): boolean {
    return this.#starting.get(work) === true;
  }

  workOf(agentId: string | undefined): T | undefined {
    return agentId === undefined ? undefined : this.#working.get(agentId);
  }

  agentOf(thread: string): string | undefined {
    return this.#agents.get(thread);
  }

  agentsOn(ids: readonly string[]): string[] {
    return [...this.#working].filter(([, work]) => ids.includes(work.id)).map(([agent]) => agent);
  }

  end(work: T): T | undefined {
    for (const [agent, each] of this.#working) {
      if (each === work) this.#working.delete(agent);
    }
    this.#starting.delete(work);
    const key = this.#queueOf(work);
    const next = (this.#queues.get(key) as T[]).shift();
    if (next === undefined) this.#queues.delete(key);
    else this.#starting.set(next, false);
    return next;
  }

  drop(ids: readonly string[]): T[] {
    for (const work of this.#starting.keys()) {
      if (ids.includes(work.id)) this.#starting.set(work, true);
    }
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
