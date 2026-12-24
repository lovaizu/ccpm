// When a file that its kind renders goes to be translated as rendered, and when as its source: each
// only while the user reads it so, as the other then shows nowhere.
import { type Accessor, createMemo } from "solid-js";
import type { FileProse } from "../../state/passages";
import { type FileTranslation, translationOfFile } from "../../state/translations";
import type { FileParts } from "./kind";
import { type FileHanded, translatesFile } from "./translatedSource";

/**
 * For a kind's `file`. `translation` is the Rendered view's, and `parts` are those that every kind
 * that renders its files gives alike.
 */
export function createRenderedTranslation(
  handed: FileHanded,
  prose: Accessor<FileProse>,
): {
  translation: Accessor<FileTranslation | undefined>;
  parts: Pick<FileParts, "renders" | "translates" | "isTranslating" | "shown">;
} {
  const { rendered, translated } = handed;
  const translation = createMemo(() =>
    rendered() && translated() ? translationOfFile(prose()) : undefined,
  );
  const source = translatesFile({ ...handed, translated: () => translated() && !rendered() });
  return {
    translation,
    parts: {
      ...source,
      renders: () => true,
      isTranslating: () => translation()?.isComing() === true || source.isTranslating(),
    },
  };
}
