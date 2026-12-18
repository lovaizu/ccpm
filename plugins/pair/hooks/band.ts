// The lines of the band over the prompt: the open point's and the pieces', how many, and what each says.
import type { Engine, PieceLine, Point, Stage } from "./kinds";

// The band's lines lie in $.state under this one name, which the engine reads only as a literal of the file that uses it, so the write and the read are both here.
const BAND = { plugin: "pair", key: "band" } as const;

/** The most piece lines that the band draws, so that a row past the band's limits never draws nothing. */
export const MAX_PIECE_LINES = 5;

const WORDS: Record<Stage, string> = {
  working: "working",
  settling: "pair is on it",
  "asks-you": "asks you",
  restarting: "starting anew",
  stopped: "stopped",
};

function ageOf(minutes: number): string {
  return minutes === 0 ? "just now" : `${minutes} min`;
}

function lineOf(piece: PieceLine): string {
  return `${piece.name} · ${WORDS[piece.stage]} · ${ageOf(piece.minutesInStage)}`;
}

function firstLineOf(text: string): string {
  return text.split("\n")[0] ?? "";
}

export function linesOf(pieces: PieceLine[], open: Point | undefined): string[] {
  const asking = (piece: PieceLine) => (piece.stage === "asks-you" ? 0 : 1);
  const ordered = pieces
    .map((piece, index) => ({ piece, index }))
    .sort(
      (a, b) =>
        asking(a.piece) - asking(b.piece) ||
        b.piece.minutesInStage - a.piece.minutesInStage ||
        a.index - b.index,
    )
    .map(({ piece }) => piece);
  const shown = ordered.slice(0, MAX_PIECE_LINES).map(lineOf);
  const left = ordered.length - shown.length;
  return [
    ...(open === undefined ? [] : [`${firstLineOf(open.text)} · waits on you`]),
    ...shown,
    ...(left > 0 ? [`+${left} more`] : []),
  ];
}

export async function writeBand($: Engine, lines: string[]): Promise<void> {
  await $.state.set(BAND, lines);
}

export async function readBand($: Engine): Promise<string[]> {
  return (await $.state.get(BAND)).value ?? [];
}
