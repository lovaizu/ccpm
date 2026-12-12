/**
 * A case's Then names an error's class too, as bun's matchers compare an error by its message
 * alone.
 */
export type Thrown = { type: unknown; message: string };

function thrownOf(error: unknown): Thrown {
  return { type: (error as object).constructor, message: (error as Error).message };
}

export function thrown(call: () => unknown): Thrown | undefined {
  try {
    call();
  } catch (error) {
    return thrownOf(error);
  }
  return undefined;
}

export async function rejected(promise: Promise<unknown>): Promise<Thrown | undefined> {
  try {
    await promise;
  } catch (error) {
    return thrownOf(error);
  }
  return undefined;
}

export async function caught(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  return undefined;
}
