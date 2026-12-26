// Which work runs when, what each worker has heard, and what is still untold.
import type { ToldByMod } from "../../contract/mod";
import type { Thread } from "../../contract/thread";

// `path` runs from the repository's top.
export type Work = { id: string; thread: string; path?: string };

/**
 * One thing said in a thread, the user's or a worker's. `key` is the id of the user's comment or
 * reply, so that the one that a work is given apart can be left out by it.
 */
export type Spoken = { key: string; words: string };

/** A thread of the review, and the part of its talk that goes to a reader. */
export type Talk = { thread: Thread; spoken: Spoken[] };

// One work at a time on each file, in the order they came, as two workers that change one file at
// once may write over each other's change, and at once across files.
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

  /**
   * True where the caller is to start `work` now. Else it waits on its file, until end() gives it.
   */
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

  /** Gives the work that waited next on `work`'s file, which the caller is to start. */
  end(work: T): T | undefined {
    for (const [agent, each] of this.#working) {
      if (each === work) this.#working.delete(agent);
    }
    this.#starting.delete(work);
    const key = this.#queueOf(work);
    const next = this.#queues.get(key)?.shift();
    if (next === undefined) this.#queues.delete(key);
    else this.#starting.set(next, false);
    return next;
  }

  /** The ids of the works that run, start, or wait on their file. */
  underWay(): string[] {
    const works = [
      ...this.#working.values(),
      ...this.#starting.keys(),
      ...[...this.#queues.values()].flat(),
    ];
    return works.map(({ id }) => id);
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

/** `talks` is what a worker is yet to hear, which counts as heard once `taken` is called. */
export type News = { talks: Talk[]; taken: () => void };

// So that each thing said reaches each thread's worker once. A spawn or a send may fail, so what it
// carries counts as heard only once the worker has taken it.
export class Heard {
  #keys = new Map<string, Set<string>>();

  #cut(thread: string, heard: ReadonlySet<string>, review: Talk[]): News {
    const talks = review.map(({ thread: each, spoken }) => ({
      thread: each,
      spoken: spoken.filter(({ key }) => !heard.has(key)),
    }));
    const keys = talks.flatMap(({ spoken }) => spoken.map(({ key }) => key));
    return { talks, taken: () => void this.#keys.set(thread, new Set([...heard, ...keys])) };
  }

  /**
   * For a new worker: the whole review but its own comment. The caller puts `talks` in its prompt,
   * and calls `taken` once the worker has started.
   * A worker started again on its thread hears the whole review again, as it starts knowing none
   * of it.
   */
  first(thread: string, review: Talk[], ownCommentId: string): News {
    return this.#cut(thread, new Set([ownCommentId]), review);
  }

  /**
   * For a thread's worker that goes on, so without that thread's talk, which it hears as it goes.
   * The caller sends `talks`, and calls `taken` once the worker has them.
   */
  since(thread: string, review: Talk[]): News {
    return this.#cut(
      thread,
      this.#keys.get(thread) ?? new Set(),
      review.filter((talk) => talk.thread.id !== thread),
    );
  }
}

/** What of a work the page is told into its thread, and on which place the work is. */
export type Post = {
  told: Extract<ToldByMod, { to: "/messages" | "/states" | "/endings" }>;
  thread: string;
  where?: string;
};

// So that nothing said of a work is lost, and a work goes on across /spot:dn and /spot:up: what the
// page is still to hear of each thread.
export class Untold {
  #kept: Post[] = [];
  #round: Promise<void> = Promise.resolve();

  /**
   * Tells what's kept, and `post` after it, in the order said. `tells` gives false where the post
   * didn't get through, which then stays, ahead of what comes after it in its thread.
   */
  tell(post: Post | undefined, tells: (post: Post) => Promise<boolean>): Promise<void> {
    // One round at a time, so that no post passes one said before it while that one's answer is due.
    const round = async (): Promise<void> => {
      if (post !== undefined) this.#kept.push(post);
      const held = new Set<string>();
      for (const each of [...this.#kept]) {
        if (!held.has(each.thread) && (await tells(each))) {
          this.#kept.splice(this.#kept.indexOf(each), 1);
        } else held.add(each.thread);
      }
    };
    this.#round = this.#round.then(round, round);
    return this.#round;
  }

  /**
   * The works that the next server is to leave under way: those `underWay`, and each whose post is
   * kept, as that server would otherwise fail a work before it hears how it ended.
   */
  working(underWay: readonly string[]): string[] {
    return [...new Set([...underWay, ...this.#kept.map(({ told }) => told.id)])];
  }
}
