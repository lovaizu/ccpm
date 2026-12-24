// A pane that the user just sized, or whose width another preference's change didn't touch, keeps
// the width it shows.
export function widthsToGive(
  widthsPx: Record<string, number | undefined>,
  shownPx: ReadonlyMap<string, number>,
): [id: string, widthPx: number][] {
  const given: [id: string, widthPx: number][] = [];
  for (const [id, widthPx] of Object.entries(widthsPx)) {
    if (widthPx !== undefined && shownPx.get(id) !== widthPx) given.push([id, widthPx]);
  }
  return given;
}
