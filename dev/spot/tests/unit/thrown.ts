// What a call throws, or a promise rejects with, as a case's Then names it: the error's class and
// its message, as bun's matchers compare an error by its message alone.

/** An error as a case's Then names it. */
export type Thrown = { type: unknown; message: string };

function thrownOf(error: unknown): Thrown {
  return { type: (error as object).constructor, message: (error as Error).message };
}

/** Gives the class and the message of what `call` throws, or undefined where it throws nothing. */
export function thrown(call: () => unknown): Thrown | undefined {
  try {
    call();
  } catch (error) {
    return thrownOf(error);
  }
  return undefined;
}

/** Gives the class and the message of what `promise` rejects with, or undefined where it resolves. */
export async function rejected(promise: Promise<unknown>): Promise<Thrown | undefined> {
  try {
    await promise;
  } catch (error) {
    return thrownOf(error);
  }
  return undefined;
}

/** Gives what `promise` rejects with, as it is, or undefined where it resolves. */
export async function caught(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  return undefined;
}
