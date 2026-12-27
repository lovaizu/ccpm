// Who hears that a file changed.

/** A path that changed, or undefined as the link opens again, when any may have. */
export type Changes = { hear(take: (path: string | undefined) => void): () => void };

export function makeChanges(): Changes & { tell(path: string | undefined): void } {
  const hearing = new Set<(path: string | undefined) => void>();
  return {
    hear(take) {
      hearing.add(take);
      return () => hearing.delete(take);
    },
    tell(path) {
      for (const take of hearing) take(path);
    },
  };
}
