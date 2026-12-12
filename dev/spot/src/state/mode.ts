// Which files the page shows, Local or PR, as the address names it by its search parameter `mode`,
// so that a reload or a step back shows the same, kept with where the user stands in the work, so
// that the page that /spot:up opens shows the mode the user left.
import { useSearchParams } from "@solidjs/router";
import { createEffect } from "solid-js";
import { isRestored, keepView, keptView } from "./view";

export type Mode = "local" | "pr";

function namedIn(search: { mode?: string | string[] }): Mode {
  return search.mode === "pr" ? "pr" : "local";
}

export function useMode(): [mode: () => Mode, choose: (mode: Mode) => void] {
  const [search, setSearch] = useSearchParams();
  return [() => namedIn(search), (mode) => setSearch({ mode: mode === "pr" ? "pr" : undefined })];
}

/**
 * The kept PR takes the place of Local only the first time, as the page opens, so that a later
 * Local, chosen or reached by a step back, holds.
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
