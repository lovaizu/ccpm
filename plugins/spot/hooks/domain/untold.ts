import type { ToldByMod } from "../../contract/mod";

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
