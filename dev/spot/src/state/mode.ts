// Which files the page shows: the repository's files as they stand, Local, or the files that the
// branch's pull request changes, each as its diff, PR, as the address names it by its search
// parameter `mode`, so that a reload or a step back shows the same, kept with where the user stands
// in the work, so that the page that /spot:up opens, whose address names none, shows the mode the
// user left.
import { useSearchParams } from "@solidjs/router";
import { createEffect } from "solid-js";
import { isRestored, keepView, keptView } from "./view";

/** The files that the page shows: `local`, the repository's as they stand; `pr`, the diff's. */
export type Mode = "local" | "pr";

// The mode that the address's search parameters name, Local for any but PR.
function namedIn(search: { mode?: string | string[] }): Mode {
  return search.mode === "pr" ? "pr" : "local";
}

/**
 * Gives, under the router, the mode that the address names, `pr` where its `mode` is `pr` and
 * `local` for any other or none, and the function that has the address name another, keeping its
 * token and the file it names.
 */
export function useMode(): [mode: () => Mode, choose: (mode: Mode) => void] {
  const [search, setSearch] = useSearchParams();
  return [() => namedIn(search), (mode) => setSearch({ mode: mode === "pr" ? "pr" : undefined })];
}

/**
 * Under the router, once the page has where the user stands from the server, has an address that
 * names Local name PR where the user left PR, in place of the address in the browser's history, the
 * first time alone, as the page opens; and from then on keeps each mode that the address names, so
 * that a later Local, chosen or reached by a step back, holds.
 */
export function useKeptMode(): void {
  const [search, setSearch] = useSearchParams();
  let opening = true;
  createEffect(
    () => ({ restored: isRestored(), named: namedIn(search), kept: keptView().mode ?? "local" }),
    ({ restored, named, kept }) => {
      if (!restored) return;
      if (opening) {
        opening = false;
        if (named === "local" && kept === "pr") {
          setSearch({ mode: "pr" }, { replace: true });
          return;
        }
      }
      if (named !== kept) keepView({ mode: named === "pr" ? "pr" : undefined });
    },
  );
}
