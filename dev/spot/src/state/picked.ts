// Which file the page shows: the one that the address names by its search parameter `path`, so that
// a reload or a step back shows the same file, else the one picked last, kept with where the user
// stands in the work; and where a link to a file of the repository leads.
import { useSearchParams } from "@solidjs/router";
import { createEffect, createSignal } from "solid-js";
import { pathsOfFiles } from "./files";
import { isRestored, keepView, keptView } from "./view";

function namedIn(search: { path?: string | string[] }): string | undefined {
  return typeof search.path === "string" ? search.path : undefined;
}

export function usePicked(): [picked: () => string | undefined, pick: (path: string) => void] {
  const [search, setSearch] = useSearchParams();
  const picked = () => namedIn(search);
  return [picked, (path) => setSearch({ path })];
}

export function useCloseFile(): () => void {
  const [, setSearch] = useSearchParams();
  return () => {
    // Kept first, so that the address naming none doesn't bring the kept file back.
    keepView({ picked: undefined, open: undefined });
    setSearch({ path: undefined });
  };
}

/**
 * A file picked last that's no longer a file of the repository, as once it's removed or moved, is
 * let go, so the page asks for a file to pick in place of failing.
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
      if (!restored) return;
      if (named !== undefined) {
        if (named !== kept) keepView({ picked: named, open: undefined });
        return;
      }
      if (kept === undefined) return;
      void pathsOfFiles().then(
        (paths) => {
          // The user may have picked a file while the paths came.
          if (namedIn(search) !== undefined) return;
          if (paths.includes(kept)) setSearch({ path: kept }, { replace: true });
          else keepView({ picked: undefined, open: undefined });
        },
        // The file tree, which asks for the same paths, shows why they didn't come.
        () => undefined,
      );
    },
  );
}

const [landing, setLanding] = createSignal<{ path: string; fragment: string } | undefined>();

export function useFileLinks(): {
  href: (path: string) => string;
  open: (path: string, fragment: string | undefined) => void;
} {
  const [, setSearch] = useSearchParams();
  return {
    href: (path) => `?${new URLSearchParams({ path }).toString()}${location.hash}`,
    open: (path, fragment) => {
      setLanding(fragment === undefined ? undefined : { path, fragment });
      setSearch({ path });
    },
  };
}

export function headingOn(path: string): string | undefined {
  const now = landing();
  return now?.path === path ? now.fragment : undefined;
}

export function landed(): void {
  setLanding(undefined);
}
