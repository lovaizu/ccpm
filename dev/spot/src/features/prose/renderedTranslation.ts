import { type Accessor, createMemo } from "solid-js";
import type { FileProse } from "./fileProse";
import type { FileHanded, FileParts } from "../sheet/kind";
import type { FileTranslation } from "../sheet/open";
import { translatesFile } from "./translatedSource";

export function createRenderedTranslation(
  handed: FileHanded,
  prose: Accessor<FileProse>,
): {
  translation: Accessor<FileTranslation | undefined>;
  parts: Pick<FileParts, "renders" | "translates" | "isTranslating" | "shown">;
} {
  const { rendered, translated } = handed;
  const translation = createMemo(() =>
    rendered() && translated() ? handed.translate.file(prose()) : undefined,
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
