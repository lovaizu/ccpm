// Which pane in a row takes the width that the user picked for it: only one whose picked width it
// doesn't already have, so that a pane that the user just sized, or whose width another change
// left as it is, keeps the width it shows.

/**
 * Gives each pane of `picked`, by its id, with the width in CSS pixels that it is to take: each
 * whose picked width is given and differs from the one that `has` gives for it, a pane that `has`
 * doesn't name taking its picked width. In the order of `picked`, or [] where no pane is to take
 * one.
 */
export function widthsToGive(
  picked: Record<string, number | undefined>,
  has: ReadonlyMap<string, number>,
): [id: string, width: number][] {
  const given: [id: string, width: number][] = [];
  for (const [id, width] of Object.entries(picked)) {
    if (width !== undefined && has.get(id) !== width) given.push([id, width]);
  }
  return given;
}
