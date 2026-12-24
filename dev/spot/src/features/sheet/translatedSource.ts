// How a file's source and its diff read in the page's language: each run that sourceProse() takes
// shows from its translation once it has come, and as written until then, and so does each line that
// its translation doesn't fit into.
import { type Accessor, createMemo } from "solid-js";
import type { FileProse } from "../../state/passages";
import type { Diff } from "../../state/pullRequest";
import {
  type FileTranslation,
  translationOfFile,
  translationOfSides,
} from "../../state/translations";
import { sourceProse } from "./fileProse";
import type { Kind, Parts } from "./kind";
import { sidesOfDiff } from "./patch";
import { type TranslatedRun, withRuns } from "./runs";
import { diffDrawnFrom } from "./translatedDiff";

export type FileHanded = Parameters<NonNullable<Kind["file"]>>[0];

type IsTranslating = NonNullable<Parts["isTranslating"]>;

function translatedRunsOf({ blocks }: FileProse, translation: FileTranslation): TranslatedRun[] {
  return blocks.flatMap(({ id, text }) => {
    const lines = translation.of(text)?.split("\n");
    return lines === undefined
      ? []
      : [{ linesFrom1: { start: id, end: id + lines.length - 1 }, lines }];
  });
}

/** For a kind's `file`. `runs` is undefined while the file shows as written. */
export function createTranslatedRuns({ path, lines, translated }: FileHanded): {
  runs: Accessor<TranslatedRun[] | undefined>;
  isTranslating: IsTranslating;
} {
  const asked = createMemo(() => {
    if (!translated()) return undefined;
    const prose = sourceProse(path, lines());
    const translation = translationOfFile(prose);
    return translation && { prose, translation };
  });
  const runs = createMemo(() => {
    const now = asked();
    return now && translatedRunsOf(now.prose, now.translation);
  });
  return { runs, isTranslating: () => asked()?.translation.isComing() === true };
}

/** For a kind's `file`. */
export const translatesFile = ((handed) => {
  const { runs, isTranslating } = createTranslatedRuns(handed);
  const shown = createMemo(() => {
    const translated = runs();
    return translated && withRuns(handed.lines(), translated);
  });
  return { translates: () => true, isTranslating, shown };
}) satisfies Kind["file"];

// The end of a file's last line starts no line of its own.
function linesIn(text: string): string[] {
  return text.replace(/\n$/, "").split("\n");
}

type DiffTranslation = { shown: () => Diff; isComing: FileTranslation["isComing"] };

/**
 * Read where a component runs, as translationOfSides() is. Undefined for a diff that holds neither
 * side's file whole, as one too large, whose lines no run of a side's file holds.
 */
function translationOfDiff(path: string, diff: Diff): DiffTranslation | undefined {
  const sides = sidesOfDiff(diff);
  if (sides === undefined) return undefined;
  const [old, next] = [linesIn(sides.old), linesIn(sides.new)];
  const [oldProse, newProse] = [sourceProse(path, old), sourceProse(path, next)];
  // The new side first, as the file's names come from the side that goes first, and the user reviews
  // what the change brings.
  const translation = translationOfSides([newProse, oldProse]);
  return {
    shown: () =>
      diffDrawnFrom(diff, {
        old: withRuns(old, translatedRunsOf(oldProse, translation)),
        new: withRuns(next, translatedRunsOf(newProse, translation)),
      }),
    isComing: translation.isComing,
  };
}

/** For a kind's `diff`, or the part of it that shows the diff's lines. */
export const translatesDiff = ((handed) => {
  const translation = createMemo(() =>
    handed.translated() ? translationOfDiff(handed.path, handed.diff()) : undefined,
  );
  const shown = createMemo(() => translation()?.shown());
  return {
    translates: () => sidesOfDiff(handed.diff()) !== undefined,
    isTranslating: () => translation()?.isComing() === true,
    shown,
  };
}) satisfies Kind["diff"];
