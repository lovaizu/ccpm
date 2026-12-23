// How the browser's storage keeps each file's translations and names beyond the page's life.
import type { Name, PassageAsked } from "../../../../plugins/spot/server/passage";
import type { FileProse } from "./passages";

/** Whose translations and names they are. */
export type Written = Pick<PassageAsked, "language" | "model"> & Pick<FileProse, "path" | "form">;

// TODO(rn@ccpm): 003 fills these. Each key starts with "spot.translation:", as those of the earlier
// way in translations.ts do, so that a full storage lets go of theirs too, and holds the way that
// spot asks the model, a number for each model, raised with each change of the mod's translate.ts
// after which the translations kept before should go again.
export function keptTranslation(_by: Written, _text: string): string | undefined {
  throw new Error("keptTranslation() isn't built yet");
}

export function keepTranslation(_by: Written, _text: string, _translation: string): void {
  throw new Error("keepTranslation() isn't built yet");
}

/**
 * Undefined where none are kept, or where the file holds fewer than half of what they name: pages of
 * several repositories share one storage, so the names may be of another repository's file at the
 * same path, such as its README.md.
 */
export function keptNames(_by: Written, _file: FileProse): Name[] | undefined {
  throw new Error("keptNames() isn't built yet");
}

export function keepNames(_by: Written, _names: readonly Name[]): void {
  throw new Error("keepNames() isn't built yet");
}
