// Which file the page shows: the one that the address names by its search parameter `path`, so that
// a reload or a step back shows the same file, kept with where the user stands in the work, so that
// an address that names none, as the one /spot:up gives, shows the file picked last.
import { useSearchParams } from "@solidjs/router";
import { createEffect } from "solid-js";
import { isRestored, keepView, keptView } from "./view";

// The path of the file that the address's search parameters name, or undefined where they name none.
function namedIn(search: { path?: string | string[] }): string | undefined {
  return typeof search.path === "string" ? search.path : undefined;
}

/**
 * Gives, under the router, the path of the file that the address names, or undefined where it
 * names none, and the function that has the address name another, keeping its token.
 */
export function usePicked(): [picked: () => string | undefined, pick: (path: string) => void] {
  const [search, setSearch] = useSearchParams();
  const picked = () => namedIn(search);
  return [picked, (path) => setSearch({ path })];
}

/**
 * Under the router, once the page has where the user stands from the server, has an address that
 * names no file name the one picked last, in place of the address in the browser's history, and
 * keeps each other file that the address names as the one picked, with no card open in its lane.
 */
export function useKeptPick(): void {
  const [search, setSearch] = useSearchParams();
  createEffect(
    () => ({
      restored: isRestored(),
      named: namedIn(search),
      kept: keptView().picked,
    }),
    ({ restored, named, kept }) => {
      if (!restored || named === kept) return;
      if (named === undefined) setSearch({ path: kept }, { replace: true });
      else keepView({ picked: named, open: undefined });
    },
  );
}
