// The matchers of bun that a case's expected value holds, typed `unknown`, as bun types each `any`,
// which the type checker would take for a value of any type the case reads.
import { expect } from "bun:test";

export const aString: unknown = expect.any(String);

export function aStringMatching(pattern: RegExp): unknown {
  return expect.stringMatching(pattern);
}
