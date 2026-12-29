import type { Talk } from "./workers";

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
