// What the page does for an HTML file otherwise than for every file: it shows the file as a browser
// does, where Point picks a part of it for a comment on the part's source lines.
import type { Kind } from "../../sheet/kind";

export const html: Kind = {
  takes: () => {
    throw new Error("TODO(rn@ccpm): html.takes, by the extensions a browser opens as HTML");
  },
  file: () => {
    throw new Error("TODO(rn@ccpm): html.file, the file in its frame, with Point");
  },
};
