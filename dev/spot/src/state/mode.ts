// Which files the page shows: the repository's files as they stand, Local, or the files that the
// branch's pull request changes, each as its diff, PR, as the address names it by its search
// parameter `mode`, so that a reload or a step back shows the same.
import { useSearchParams } from "@solidjs/router";

/** The files that the page shows: `local`, the repository's as they stand; `pr`, the diff's. */
export type Mode = "local" | "pr";

/**
 * Gives, under the router, the mode that the address names, `pr` where its `mode` is `pr` and
 * `local` for any other or none, and the function that has the address name another, keeping its
 * token and the file it names.
 */
export function useMode(): [mode: () => Mode, choose: (mode: Mode) => void] {
  const [search, setSearch] = useSearchParams();
  return [
    () => (search.mode === "pr" ? "pr" : "local"),
    (mode) => setSearch({ mode: mode === "pr" ? "pr" : undefined }),
  ];
}
