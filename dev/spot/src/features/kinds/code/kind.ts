// Which files are code, which the page shows as every file, and which no wider kind then takes.
import type { Kind } from "../../sheet/kind";

export const code: Kind = {
  takes: () => {
    throw new Error("TODO(rn@ccpm): code.takes, by a language whose grammar the page carries");
  },
};
