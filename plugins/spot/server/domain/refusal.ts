// What Domain refuses by, and why.
import { hasCode } from "../../contract/message";

export type Why = "wrong" | "outside" | "missing" | "ended" | "unfit" | "unkept" | "failed";

export class Refusal extends Error {
  constructor(
    readonly why: Why,
    message: string,
  ) {
    super(message);
  }
}

/** For a catch of what Git or `gh` threw, which carries the code by which Infra's errors go. */
export function failedBy(code: "EGIT" | "EGH", why?: string) {
  return (error: unknown): never => {
    if (!(error instanceof Error && hasCode(error, code))) throw error;
    throw new Refusal("failed", [why, error.message].filter(Boolean).join(": "));
  };
}

export function keeping(write: () => void): void {
  try {
    write();
  } catch (error) {
    throw new Refusal("unkept", `the change can't be kept: ${String(error)}`);
  }
}
