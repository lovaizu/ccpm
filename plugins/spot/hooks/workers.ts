// Which comment or reply of the page goes to a worker now, and which worker each thread and each
// work belongs to: one at a time on each file, in the order they came, as two workers that change
// one file at once may write over each other's change, and at once across files.

// `path` runs from the repository's top, and is left out for a comment on no file.
export type Work = { id: string; thread: string; path?: string };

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

  take(work: T): boolean {
    const key = this.#queueOf(work);
    const waiting = this.#queues.get(key);
    if (waiting === undefined) {
      this.#queues.set(key, []);
      return true;
    }
    waiting.push(work);
    return false;
  }

  started(work: T, agentId: string): void {
    this.#working.set(agentId, work);
    this.#agents.set(work.thread, agentId);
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
    const key = this.#queueOf(work);
    const next = (this.#queues.get(key) as T[]).shift();
    if (next === undefined) this.#queues.delete(key);
    return next;
  }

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
