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

// A quoted key is taken whole, as it may hold what reads as an item's number.
const KEY_OR_ITEM_NUMBER = /"(?:[^"\\]|\\.)*"|\[\d+\]/g;

function withoutItemNumbers(path: string): string {
  return path.replace(KEY_OR_ITEM_NUMBER, (found) => (found.startsWith('"') ? found : "[]"));
}

export function differOnlyInItemNumbers(one: string, other: string): boolean {
  return withoutItemNumbers(one) === withoutItemNumbers(other);
}

export function pathOf(steps: readonly [Step, ...Step[]]): string {
  return steps.map((step, index) => written(step, index === 0)).join("");
}
