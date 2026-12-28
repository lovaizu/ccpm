export type Field = { name: string; text: string };

export function fieldsOf(input: Record<string, unknown>): Field[] {
  return Object.entries(input).map(([name, value]) => ({
    name,
    text: typeof value === "string" ? value : JSON.stringify(value, null, 2),
  }));
}
