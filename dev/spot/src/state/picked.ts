// Which file the page shows: the one that the address names by its search parameter `path`, so that
// a reload or a step back shows the same file.
import { useSearchParams } from "@solidjs/router";

/**
 * Gives, under the router, the path of the file that the address names, or undefined where it
 * names none, and the function that has the address name another, keeping its token.
 */
export function usePicked(): [picked: () => string | undefined, pick: (path: string) => void] {
  const [search, setSearch] = useSearchParams();
  const picked = () => (typeof search.path === "string" ? search.path : undefined);
  return [picked, (path) => setSearch({ path })];
}
