// Which pane in a row takes the width that the user picked for it: only one whose picked width it
// doesn't already have, so that a pane that the user just sized, or whose width another change
// left as it is, keeps the width it shows.

/**
 * Gives each pane of `widths`, by its id, with the width in CSS pixels that it is to take: each
 * whose width `widths` gives and differs from the one that `shown` gives for it, a pane that
 * `shown` doesn't name taking the width of `widths`. In the order of `widths`, or [] where no pane
 * is to take one.
 */
export function widthsToGive(
  widths: Record<string, number | undefined>,
  shown: ReadonlyMap<string, number>,
): [id: string, width: number][] {
  const given: [id: string, width: number][] = [];
  for (const [id, width] of Object.entries(widths)) {
    if (width !== undefined && shown.get(id) !== width) given.push([id, width]);
  }
  return given;
}
