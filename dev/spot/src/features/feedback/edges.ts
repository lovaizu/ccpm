// Which threads of a file lie out of view above the part of the lane that shows and which below it,
// as the arrows at the lane's edges count and mark them.

export type View = { topPx: number; bottomPx: number };

type Beyond<G> = { count: number; nearest: G | undefined; unseen: boolean };

/** An element that starts within the view is in view, however far it reaches below it. */
export function beyondOf<T, G extends { topPx: number; threads: T[] }>(
  groups: G[],
  view: View,
  hasUnseen: (thread: T) => boolean,
): { above: Beyond<G>; below: Beyond<G> } {
  const above = groups.filter((group) => group.topPx < view.topPx);
  const below = groups.filter((group) => group.topPx > view.bottomPx);
  const count = (held: G[]) => held.reduce((sum, group) => sum + group.threads.length, 0);
  const unseen = (held: G[]) => held.some((group) => group.threads.some(hasUnseen));
  return {
    above: { count: count(above), nearest: above.at(-1), unseen: unseen(above) },
    below: { count: count(below), nearest: below[0], unseen: unseen(below) },
  };
}
