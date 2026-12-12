// What the page is still to hear of each work while no server runs, and which works the next server
// of the session leaves under way, so that a work goes on across /spot:dn and /spot:up.

export type Post = {
  path: "/messages" | "/states" | "/endings";
  message: { id: string } & Record<string, unknown>;
  // What the toast names where the post doesn't reach the page.
  lost: string;
};

export class Untold {
  #working = new Set<string>();
  #kept: Post[] = [];

  took(id: string): void {
    this.#working.add(id);
  }

  ended(id: string): void {
    this.#working.delete(id);
  }

  keep(post: Post): void {
    this.#kept.push(post);
  }

  takeKept(): Post[] {
    return this.#kept.splice(0);
  }

  // A work whose end is kept stays under way until the next server hears that end, as that server
  // would otherwise fail it before it hears how it ended.
  working(): string[] {
    return [...new Set([...this.#working, ...this.#kept.map(({ message }) => message.id)])];
  }
}
