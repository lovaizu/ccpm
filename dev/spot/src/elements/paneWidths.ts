// The width that each pane starts at and keeps.

export const FILES_REM = 16;
export const LANE_PERCENT = 35;

// The lane opens as wide beside the hidden file tree as beside the shown one, so that a reload or
// another file doesn't move the lane.
export function laneBesideHiddenFilesPx(widths: {
  pagePx: number;
  remPx: number;
  filesPx: number | undefined;
}): number {
  const filesPx = widths.filesPx ?? FILES_REM * widths.remPx;
  return Math.round(((widths.pagePx - filesPx) * LANE_PERCENT) / 100);
}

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
