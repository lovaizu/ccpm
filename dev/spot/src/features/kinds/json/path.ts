export type Step = string | number;

const DOT_READABLE_NAME = /^[\p{ID_Start}$_][\p{ID_Continue}$\u200C\u200D]*$/u;

function written(step: Step, first: boolean): string {
  if (typeof step === "number") return `[${step}]`;
  if (!DOT_READABLE_NAME.test(step)) return `[${JSON.stringify(step)}]`;
  return first ? step : `.${step}`;
}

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
