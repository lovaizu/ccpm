import { expect } from "bun:test";

export const aString: unknown = expect.any(String);

export function aStringMatching(pattern: RegExp): unknown {
  return expect.stringMatching(pattern);
}
