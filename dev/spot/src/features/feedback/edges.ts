// Which threads of a file lie out of view above the part of the lane that shows and which below it,
// as the arrows at the lane's edges count them, and which lies nearest each way, as a press on an
// arrow goes to it.

/** The part of the lane that shows, from `top` to `bottom`, in pixels from the lane's top. */
export type View = { top: number; bottom: number };

/** The threads that lie out of view one way: how many, and the group that lies nearest the view. */
type Beyond<G> = { count: number; nearest: G | undefined };

/**
 * Gives, of `groups`, each the threads on one element whose top lies `top` pixels below the lane's
 * top, in their order down the file, as groupsOf() of cards.ts gives them, the threads whose
 * element starts above `view.top` as `above` and those whose element starts below `view.bottom` as
 * `below`, each with the count of their threads and the group nearest the view, the lowest above
 * or the highest below, or a count of 0 and no group where none lies that way. An element that
 * starts within the view is in view, however far it reaches below it.
 */
export function beyondOf<G extends { top: number; threads: unknown[] }>(
  groups: G[],
  view: View,
): { above: Beyond<G>; below: Beyond<G> } {
  const above = groups.filter((group) => group.top < view.top);
  const below = groups.filter((group) => group.top > view.bottom);
  const count = (held: G[]) => held.reduce((sum, group) => sum + group.threads.length, 0);
  return {
    above: { count: count(above), nearest: above.at(-1) },
    below: { count: count(below), nearest: below[0] },
  };
}
