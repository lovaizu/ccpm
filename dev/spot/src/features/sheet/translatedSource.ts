// How a file's source and its diff read in the page's language: each run that sourceProse() takes
// shows from its translation once it has come, and as written until then, and so does each line that
// its translation doesn't fit into, or each line of the passage that wraps over it.
import { createMemo } from "solid-js";
import type { FileProse } from "../../state/passages";
import type { FitsLine } from "../../state/proseInPlace";
import type { Diff } from "../../state/pullRequest";
import {
  type FileTranslation,
  translationOfFile,
  translationOfSides,
} from "../../state/translations";
import { sourceProse } from "./fileProse";
import type { Kind } from "./kind";
import { linesIn, markedFrom1Of, sidesOfDiff } from "./patch";
import { type TranslatedRun, withRuns } from "./runs";
import { diffDrawnFrom } from "./translatedDiff";
import { joinedSource, type JoinedSource } from "./wrappedProse";

function translatedRunsOf({ blocks }: FileProse, translation: FileTranslation): TranslatedRun[] {
  return blocks.flatMap(({ id, text }) => {
    const lines = translation.of(text)?.split("\n");
    return lines === undefined
      ? []
      : [{ linesFrom1: { start: id, end: id + lines.length - 1 }, lines }];
  });
}

function translatedLinesOf(
  { texts, laidOverLines }: JoinedSource,
  prose: FileProse,
  translation: FileTranslation,
): string[] {
  return laidOverLines(withRuns(texts, translatedRunsOf(prose, translation)));
}

/** What a kind holds each line of a file to, by the file's lines. */
type LineRuleOf = (lines: readonly string[]) => FitsLine | undefined;

/** For a kind's `file`. */
export const translatesFile = (({ path, lines, translated }, lineRuleOf?: LineRuleOf) => {
  const asked = createMemo(() => {
    if (!translated()) return undefined;
    const joined = joinedSource(path, lines());
    const prose = sourceProse(path, joined.texts, lineRuleOf?.(lines()));
    const translation = translationOfFile(prose);
    return translation && { joined, prose, translation };
  });
  const shown = createMemo(() => {
    const now = asked();
    return now && translatedLinesOf(now.joined, now.prose, now.translation);
  });
  return {
    translates: () => true,
    isTranslating: () => asked()?.translation.isComing() === true,
    shown,
  };
}) satisfies Kind["file"];

type DiffTranslation = { shown: () => Diff; isComing: FileTranslation["isComing"] };

/**
 * Read where a component runs, as translationOfSides() is. Undefined for a diff that holds neither
 * side's file whole, as one too large, whose lines no run of a side's file holds.
 */
function translationOfDiff(
  path: string,
  diff: Diff,
  lineRuleOf: LineRuleOf | undefined,
): DiffTranslation | undefined {
  const sides = sidesOfDiff(diff);
  if (sides === undefined) return undefined;
  const [old, next] = [linesIn(sides.old), linesIn(sides.new)];
  const marked = markedFrom1Of(diff.diff);
  const [oldJoined, newJoined] = [
    joinedSource(path, old, marked.old),
    joinedSource(path, next, marked.new),
  ];
  const [oldProse, newProse] = [
    sourceProse(path, oldJoined.texts, lineRuleOf?.(old)),
    sourceProse(path, newJoined.texts, lineRuleOf?.(next)),
  ];
  // The new side first, as the file's names come from the side that goes first, and the user reviews
  // what the change brings.
  const translation = translationOfSides([newProse, oldProse]);
  return {
    shown: () =>
      diffDrawnFrom(diff, {
        old: translatedLinesOf(oldJoined, oldProse, translation),
        new: translatedLinesOf(newJoined, newProse, translation),
      }),
    isComing: translation.isComing,
  };
}

/** For a kind's `diff`, or the part of it that shows the diff's lines. */
export const translatesDiff = ((handed, lineRuleOf?: LineRuleOf) => {
  const translation = createMemo(() =>
    handed.translated() ? translationOfDiff(handed.path, handed.diff(), lineRuleOf) : undefined,
  );
  const shown = createMemo(() => translation()?.shown());
  return {
    translates: () => sidesOfDiff(handed.diff()) !== undefined,
    isTranslating: () => translation()?.isComing() === true,
    shown,
  };
}) satisfies Kind["diff"];
