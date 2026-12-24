// When a file that its kind renders goes to be translated as rendered: only while the user reads it
// so, as its Source view goes by its lines.
import { type Accessor, createMemo } from "solid-js";
import type { FileProse } from "../../state/passages";
import { type FileTranslation, translationOfFile } from "../../state/translations";
import type { Kind, Parts } from "./kind";

type FileHanded = Parameters<NonNullable<Kind["file"]>>[0];

/** For the part of a kind's `file` that shows the Rendered view. */
export function createRenderedTranslation(
  { rendered, translated }: FileHanded,
  prose: Accessor<FileProse>,
): {
  translation: Accessor<FileTranslation | undefined>;
  isTranslating: NonNullable<Parts["isTranslating"]>;
} {
  const translation = createMemo(() =>
    rendered() && translated() ? translationOfFile(prose()) : undefined,
  );
  return {
    translation,
    isTranslating: () => (rendered() ? translation()?.isComing() === true : undefined),
  };
}
