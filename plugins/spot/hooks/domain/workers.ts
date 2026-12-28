import type { ToldByMod } from "../../contract/mod";
import type { Thread } from "../../contract/thread";

export type Work = { id: string; thread: string; path?: string };

export type Spoken = { key: string; words: string };

export type Talk = { thread: Thread; spoken: Spoken[] };

export class Workers<T extends Work> {
  #queues = new Map<string, T[]>();
  #working = new Map<string, T>();
  #agents = new Map<string, string>();
  #starting = new Map<T, boolean>();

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
    const next = this.#queues.get(key)?.shift();
    if (next === undefined) this.#queues.delete(key);
    else this.#starting.set(next, false);
    return next;
  }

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

export type News = { talks: Talk[]; taken: () => void };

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

  first(thread: string, review: Talk[], ownCommentId: string): News {
    return this.#cut(thread, new Set([ownCommentId]), review);
  }

  since(thread: string, review: Talk[]): News {
    return this.#cut(
      thread,
      this.#keys.get(thread) ?? new Set(),
      review.filter((talk) => talk.thread.id !== thread),
    );
  }
}

export type Post = {
  told: Extract<ToldByMod, { to: "/messages" | "/states" | "/endings" }>;
  thread: string;
  where?: string;
};

export class Untold {
  #kept: Post[] = [];
  #round: Promise<void> = Promise.resolve();

  tell(post: Post | undefined, tells: (post: Post) => Promise<boolean>): Promise<void> {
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

  working(underWay: readonly string[]): string[] {
    return [...new Set([...underWay, ...this.#kept.map(({ told }) => told.id)])];
  }
}
