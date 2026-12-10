// What a card of a permission request shows of the tool's input, so that the user sees what the
// tool would do before deciding.

/** A field of a tool's input: its name, as Claude Code names it, and its value as text. */
export type Field = { name: string; text: string };

/**
 * Gives each field of `input`, in its order: a text value as it stands, as a command or a file's
 * content reads best so, and any other value as JSON, indented; or [] where `input` has no field.
 */
export function fieldsOf(input: Record<string, unknown>): Field[] {
  return Object.entries(input).map(([name, value]) => ({
    name,
    text: typeof value === "string" ? value : JSON.stringify(value, null, 2),
  }));
}
