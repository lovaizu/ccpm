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
