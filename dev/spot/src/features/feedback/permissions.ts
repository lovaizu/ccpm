// What a card of a permission request shows of the tool's input, so that the user sees what the
// tool would do before deciding.

export type Field = { name: string; text: string };

/** A text value stands as it is, as a command or a file's content reads best so. */
export function fieldsOf(input: Record<string, unknown>): Field[] {
  return Object.entries(input).map(([name, value]) => ({
    name,
    text: typeof value === "string" ? value : JSON.stringify(value, null, 2),
  }));
}
