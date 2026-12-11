// Which threads of a file lie out of view above the part of the lane that shows and which below it,
// as the arrows at the lane's edges count and mark them, and which lies nearest each way, as a press
// on an arrow goes to it.

/** The part of the lane that shows, from `top` to `bottom`, in pixels from the lane's top. */
export type View = { top: number; bottom: number };

/**
 * The threads that lie out of view one way: how many, the group that lies nearest the view, and
 * whether any of them holds an answer that the user hasn't seen.
 */
type Beyond<G> = { count: number; nearest: G | undefined; unseen: boolean };

/**
 * Gives, of `groups`, each the threads on one element whose top lies `top` pixels below the lane's
 * top, in their order down the file, as groupsOf() of cards.ts gives them, the threads whose
 * element starts above `view.top` as `above` and those whose element starts below `view.bottom` as
 * `below`, each with the count of their threads, the group nearest the view, the lowest above or
 * the highest below, and whether `hasUnseen` holds for any of their threads, or a count of 0, no
 * group, and false where none lies that way. An element that starts within the view is in view,
 * however far it reaches below it.
 */
export function beyondOf<T, G extends { top: number; threads: T[] }>(
  groups: G[],
  view: View,
  hasUnseen: (thread: T) => boolean,
): { above: Beyond<G>; below: Beyond<G> } {
  const above = groups.filter((group) => group.top < view.top);
  const below = groups.filter((group) => group.top > view.bottom);
  const count = (held: G[]) => held.reduce((sum, group) => sum + group.threads.length, 0);
  const unseen = (held: G[]) => held.some((group) => group.threads.some(hasUnseen));
  return {
    above: { count: count(above), nearest: above.at(-1), unseen: unseen(above) },
    below: { count: count(below), nearest: below[0], unseen: unseen(below) },
  };
}
