// A pane that the user just sized, or whose width another preference's change didn't touch, keeps
// the width it shows.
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
