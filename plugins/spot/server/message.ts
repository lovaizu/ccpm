// When a JSON message that comes into spot is refused: where it isn't the object its reader takes,
// named with what that reader accepts. The mod and the page import it too, through session.ts, so
// it uses only what JavaScript itself has.

/** A message whose JSON spot can't take, named with what it accepts. */
export class WrongMessage extends Error {}

/** Gives whether `value` is a JSON object, not a list. */
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Gives whether `value` is text that isn't empty, such as an id or a path. */
export function isText(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}
