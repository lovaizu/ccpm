// Which files are code, which the page shows as every file, and which no wider kind then takes.
import { languageIdOf } from "../../sheet/highlight";
import type { Kind } from "../../sheet/kind";

export const code: Kind = {
  takes: (path) => languageIdOf(path) !== undefined,
};
