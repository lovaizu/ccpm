// How a part of the page shows what comes later, such as a diagram that Mermaid draws: only what
// comes for what it shows now, as what it shows may change before the work for the last one ends.

export function whyOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function untilStale<T>(
  work: Promise<T>,
  show: (value: T) => void,
  fail: (why: string) => void,
): () => void {
  let current = true;
  work.then(
    (value) => {
      if (current) show(value);
    },
    (error: unknown) => {
      if (current) fail(whyOf(error));
    },
  );
  return () => {
    current = false;
  };
}
