import * as v from "../packages/valibot.js";

export class WrongMessage extends Error {}

const MOST_CHARS_SHOWN = 100;

export function shown(value: unknown): string {
  if (value === undefined) return "left out";
  const text = typeof value === "number" ? String(value) : JSON.stringify(value);
  return text.length > MOST_CHARS_SHOWN ? `${text.slice(0, MOST_CHARS_SHOWN)}…` : text;
}

export function eitherOf(values: readonly string[]): string {
  const quoted = values.map((value) => `"${value}"`);
  const before = quoted.slice(0, -1);
  const comma = before.length > 1 ? "," : "";
  return `${before.join(", ")}${comma} or ${quoted.slice(-1).join()}`;
}

export function parsed<const TSchema extends v.GenericSchema>(
  schema: TSchema,
  value: unknown,
  wholeMessage?: string,
): v.InferOutput<TSchema> {
  const result = v.safeParse(schema, value, { abortEarly: true });
  if (result.success) return result.output;
  const [issue] = result.issues;
  const path = v.getDotPath(issue);
  const isPlaceNamed = wholeMessage === undefined && (issue.path?.length ?? 0) <= 1;
  const place = path === null || isPlaceNamed ? "" : ` at ${path}`;
  throw new WrongMessage(`${wholeMessage ?? issue.message}, not ${shown(issue.input)}${place}`);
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

export const Text = (message?: string) => v.pipe(v.string(message), v.nonEmpty(message));

export const Words = (message?: string) =>
  v.pipe(
    v.string(message),
    v.check((text) => text.trim() !== "", message),
    v.trim(),
  );

const notList = (message?: string) => v.check((value) => !Array.isArray(value), message);

const messageOfFieldLeftOutOrObject =
  (entries: v.ObjectEntries, message: string) =>
  (issue: v.ObjectIssue): string => {
    const key = issue.path?.[0]?.key;
    const field = typeof key === "string" ? entries[key] : undefined;
    const leftOut = field === undefined ? undefined : v.safeParse(field, undefined).issues?.[0];
    return leftOut?.message ?? message;
  };

export const JsonObject = <const TEntries extends v.ObjectEntries>(
  entries: TEntries,
  message?: string,
) =>
  v.pipe(
    v.unknown(),
    notList(message),
    v.object(
      entries,
      message === undefined ? undefined : messageOfFieldLeftOutOrObject(entries, message),
    ),
  );

export const JsonRecord = (message?: string) =>
  v.pipe(v.unknown(), notList(message), v.record(v.string(), v.unknown(), message));

export function hasCode(error: unknown, code: string): boolean {
  return v.is(v.object({ code: v.literal(code) }), error);
}
