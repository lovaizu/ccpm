// How a comment writes the place of a part in a JSON file, such as values[2], so that Claude Code
// finds the value that it names.

/** A key of an object, or an index of an array, counted from 0. */
export type Step = string | number;

export function pathOf(_steps: readonly [Step, ...Step[]]): string {
  throw new Error("TODO(rn@ccpm): pathOf, the steps written as one path");
}
