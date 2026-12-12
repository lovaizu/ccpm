// When a JSON message that comes into spot is refused. The mod and the page import it too, through
// session.ts, so it uses only what JavaScript itself has.

/** A message whose JSON spot can't take, named with what it accepts. */
export class WrongMessage extends Error {}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isText(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}
