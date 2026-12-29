import { hasCode } from "../../contract/message";

export type Why =
  | "wrong"
  | "outside"
  | "missing"
  | "ended"
  | "unfit"
  | "unkept"
  | "unread"
  | "failed";

export class Refusal extends Error {
  constructor(
    readonly why: Why,
    message: string,
  ) {
    super(message);
  }
}

export function failedBy(code: "EGIT" | "EGH", why?: string) {
  return (error: unknown): never => {
    if (!(error instanceof Error && hasCode(error, code))) throw error;
    throw new Refusal("failed", [why, error.message].filter(Boolean).join(": "));
  };
}

export function readingPreferences<T>(read: () => T): T {
  try {
    return read();
  } catch (error) {
    throw new Refusal("unread", `the preferences can't be used: ${String(error)}`);
  }
}

export function keeping(write: () => void): void {
  try {
    write();
  } catch (error) {
    throw new Refusal("unkept", `the change can't be kept: ${String(error)}`);
  }
}
