// The lines of the band over the prompt: the open point whole and the pieces', how many, and what each says.
import type { Engine, PieceLine, Point, Stage } from "./kinds";

// The band's lines lie in $.state under this one name, which the engine reads only as a literal of the file that uses it, so the write and the read are both here.
const BAND = { plugin: "pair", key: "band" } as const;

/** The most piece lines that the band draws, so that a row past the band's limits never draws nothing. */
export const MAX_PIECE_LINES = 5;

/** The most lines in all, a first value that the user's try confirms: the files give no number, and a
 * row past the band's limits draws nothing. The point's own lines never give way to it. */
export const MAX_BAND_LINES = 20;

// Marks and no word, so that what the user reads has no language but the one the notice agent wrote it in.
const SAID = "💬";

const MARKS: Record<Stage, string> = {
  working: "▶",
  settling: "⏳",
  "asks-you": "❓",
  restarting: "↻",
  stopped: "■",
};

function ageOf(minutes: number): string {
  return `${minutes}′`;
}

function lineOf(piece: PieceLine): string {
  const age = piece.minutesInStage === null ? [] : [ageOf(piece.minutesInStage)];
  const stood = piece.progress === null ? [] : [piece.progress];
  return [piece.name, MARKS[piece.stage], ...age, ...stood].join(" · ");
}

export function linesOf(pieces: PieceLine[], open: Point | undefined): string[] {
  const asking = (piece: PieceLine) => (piece.stage === "asks-you" ? 0 : 1);
  const ordered = pieces
    .map((piece, index) => ({ piece, index }))
    .sort(
      (a, b) =>
        asking(a.piece) - asking(b.piece) ||
        (b.piece.minutesInStage ?? 0) - (a.piece.minutesInStage ?? 0) ||
        a.index - b.index,
    )
    .map(({ piece }) => piece);
  const shown = ordered.slice(0, MAX_PIECE_LINES).map(lineOf);
  const left = ordered.length - shown.length;
  const after = [...shown, ...(left > 0 ? [`+${left}`] : [])];
  const point = open === undefined ? [] : open.text.split("\n");
  return [
    ...point,
    ...saidLines(open?.said ?? [], MAX_BAND_LINES - point.length - after.length),
    ...after,
  ];
}

// Each text whole under one header, as far as `room` lines go; the first that doesn't fit ends it,
// so that no text shows cut.
function saidLines(texts: string[], room: number): string[] {
  const lines: string[] = [];
  for (const text of texts) {
    const own = text.split("\n");
    if (lines.length + own.length + 1 > room) break;
    lines.push(...own);
  }
  return lines.length === 0 ? [] : [SAID, ...lines];
}

export async function writeBand($: Engine, lines: string[]): Promise<void> {
  await $.state.set(BAND, lines);
}

export async function readBand($: Engine): Promise<string[]> {
  return (await $.state.get(BAND)).value ?? [];
}
