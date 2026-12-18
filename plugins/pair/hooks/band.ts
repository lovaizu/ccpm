// The lines of the band over the prompt: the pieces', how many, and what each says.
import type { Engine, PieceLine } from "./kinds";
import type { Words } from "./words";

// The band's lines lie in $.state under this one name, which the engine reads only as a literal of the file that uses it, so the write and the read are both here.
const BAND = { plugin: "pair", key: "band" } as const;

/** The most piece lines that the band draws, so that a row past the band's limits never draws nothing. */
export const MAX_PIECE_LINES = 5;

function lineOf(piece: PieceLine, words: Words): string {
  const age = piece.minutesInStage === null ? [] : [words.age(piece.minutesInStage)];
  const stood = piece.progress === null ? [] : [piece.progress];
  return [piece.name, words.stage[piece.stage], ...age, ...stood].join(" · ");
}

export function linesOf(pieces: PieceLine[], words: Words): string[] {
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
  const shown = ordered.slice(0, MAX_PIECE_LINES).map((piece) => lineOf(piece, words));
  const left = ordered.length - shown.length;
  return [...shown, ...(left > 0 ? [words.more(left)] : [])];
}

export async function writeBand($: Engine, lines: string[]): Promise<void> {
  await $.state.set(BAND, lines);
}

export async function readBand($: Engine): Promise<string[]> {
  return (await $.state.get(BAND)).value ?? [];
}
