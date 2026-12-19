// How a comment writes the place of a part in a JSON file, such as values[2], so that Claude Code
// finds the value that it names.

/** A key of an object, or an index of an array, counted from 0. */
export type Step = string | number;

// A name that JavaScript reads after a dot, as its grammar's IdentifierName.
const NAME = /^[\p{ID_Start}$_][\p{ID_Continue}$\u200C\u200D]*$/u;

function written(step: Step, first: boolean): string {
  if (typeof step === "number") return `[${step}]`;
  if (!NAME.test(step)) return `[${JSON.stringify(step)}]`;
  return first ? step : `.${step}`;
}

export function pathOf(steps: readonly [Step, ...Step[]]): string {
  return steps.map((step, index) => written(step, index === 0)).join("");
}
