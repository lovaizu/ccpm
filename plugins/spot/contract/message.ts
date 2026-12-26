// How a wrong shape is refused, and in what words. The page, the server, and the mod import the
// contract, so its modules use only what JavaScript and the plugin's own files have.
import * as v from "../packages/valibot.js";

/** A message whose JSON spot can't take, named with what it accepts. */
export class WrongMessage extends Error {}

// A kept file's list of threads may run long, and a refusal shows only enough to find it by.
const SHOWN_CHARS = 100;

export function shown(value: unknown): string {
  if (value === undefined) return "left out";
  // JSON writes a number past its bounds, such as Infinity, as null.
  const text = typeof value === "number" ? String(value) : JSON.stringify(value);
  return text.length > SHOWN_CHARS ? `${text.slice(0, SHOWN_CHARS)}…` : text;
}

/**
 * `message`, where given, names what `value` must be as a whole, in place of the schema's own
 * words, as for a kept list whose every part spot wrote. A refusal shows the value that failed, and
 * where it lies in `value` where the message doesn't name that place.
 */
export function parsed<const TSchema extends v.GenericSchema>(
  schema: TSchema,
  value: unknown,
  message?: string,
): v.InferOutput<TSchema> {
  const result = v.safeParse(schema, value, { abortEarly: true });
  if (result.success) return result.output;
  const [issue] = result.issues;
  const path = v.getDotPath(issue);
  const isPlaceNamed = message === undefined && (issue.path?.length ?? 0) <= 1;
  const place = path === null || isPlaceNamed ? "" : ` at ${path}`;
  throw new WrongMessage(`${message ?? issue.message}, not ${shown(issue.input)}${place}`);
}

export function jsonOf(text: string, what: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    /* istanbul ignore if -- JSON.parse() throws SyntaxError alone */
    if (!(error instanceof SyntaxError)) throw error;
    throw new WrongMessage(`${what} must be JSON`);
  }
}

export function fieldsOf<const TEntries extends v.ObjectEntries>(
  message: unknown,
  what: string,
  entries: TEntries,
) {
  return parsed(JsonObject(entries, `${what} must be a JSON object`), message);
}

/** For a check of the contract, whose refusal `unreadable` gives in the page's language. */
export function readByServer<T>(
  read: (value: unknown) => T,
  value: unknown,
  unreadable: (why: string) => string,
): T {
  try {
    return read(value);
  } catch (error) {
    /* istanbul ignore if -- the contract's checks throw WrongMessage alone */
    if (!(error instanceof WrongMessage)) throw error;
    throw new Error(unreadable(error.message));
  }
}

/** A string that holds a character, as an id or a path does. */
export const Text = (message?: string) => v.pipe(v.string(message), v.nonEmpty(message));

/** Words with their spaces at their ends cut, which a refusal shows as they came. */
export const Words = (message?: string) =>
  v.pipe(
    v.string(message),
    v.check((text) => text.trim() !== "", message),
    v.trim(),
  );

// valibot's object and record take a list too, which no JSON object of spot's is.
const notList = (message?: string) => v.check((value) => !Array.isArray(value), message);

// valibot names a field left out by the object's message, where spot names it by the field's own.
const fieldOrObject =
  (entries: v.ObjectEntries, message: string) =>
  (issue: v.ObjectIssue): string => {
    const key = issue.path?.[0]?.key;
    const field = typeof key === "string" ? entries[key] : undefined;
    const leftOut = field === undefined ? undefined : v.safeParse(field, undefined).issues?.[0];
    return leftOut?.message ?? message;
  };

// With no message of its own, the object takes the message that valibot's message() gives it.
export const JsonObject = <const TEntries extends v.ObjectEntries>(
  entries: TEntries,
  message?: string,
) =>
  v.pipe(
    v.unknown(),
    notList(message),
    v.object(entries, message === undefined ? undefined : fieldOrObject(entries, message)),
  );

export const JsonRecord = (message?: string) =>
  v.pipe(v.unknown(), notList(message), v.record(v.string(), v.unknown(), message));

/** As Node's errors carry a code, such as ENOENT, which Bun's take too. */
export function hasCode(error: unknown, code: string): boolean {
  return v.is(v.object({ code: v.literal(code) }), error);
}
