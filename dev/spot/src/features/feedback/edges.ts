export type Visible = { topPx: number; bottomPx: number };

type Beyond<G> = { count: number; nearest: G | undefined; unseen: boolean };

export function beyondOf<T, G extends { topPx: number; threads: T[] }>(
  groups: G[],
  visible: Visible,
  hasUnseen: (thread: T) => boolean,
): { above: Beyond<G>; below: Beyond<G> } {
  const above = groups.filter((group) => group.topPx < visible.topPx);
  const below = groups.filter((group) => group.topPx > visible.bottomPx);
  const count = (held: G[]) => held.reduce((sum, group) => sum + group.threads.length, 0);
  const unseen = (held: G[]) => held.some((group) => group.threads.some(hasUnseen));
  return {
    above: { count: count(above), nearest: above.at(-1), unseen: unseen(above) },
    below: { count: count(below), nearest: below[0], unseen: unseen(below) },
  };
}
