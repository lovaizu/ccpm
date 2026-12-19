// How the parts of a JSON file look on the page as a document, and how the user picks each part for
// a comment on its path and lines.
import type { JSX } from "@solidjs/web";
import type { LineRange } from "../../../state/feedback";
import type { Part } from "./document";

export default function JsonDocument(_props: {
  parts: Part[];
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
}): JSX.Element {
  throw new Error("TODO(rn@ccpm): JsonDocument, each part drawn and picked");
}
