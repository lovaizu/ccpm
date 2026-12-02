// Which file the page shows: the one that the address names by its search parameter `path`, so that
// a reload or a step back shows the same file, kept with where the user stands in the work, so that
// an address that names none, as the one /spot:up gives, shows the file picked last, while it's
// still a file of the repository, until the user closes it; and where a link to a file of the
// repository leads, at the heading it names.
import { useSearchParams } from "@solidjs/router";
import { createEffect, createSignal } from "solid-js";
import { pathsOfFiles } from "./files";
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
 * Gives, under the router, the function that closes the file that the address names: the address
 * then names none, and where the user stands keeps no file and no card open, so the page shows as
 * before a file is picked, a reload included.
 */
export function useCloseFile(): () => void {
  const [, setSearch] = useSearchParams();
  return () => {
    // Kept first, so that the address naming none doesn't bring the kept file back.
    keepView({ picked: undefined, open: undefined });
    setSearch({ path: undefined });
  };
}

/**
 * Under the router, once the page has where the user stands from the server, has an address that
 * names no file name the one picked last, in place of the address in the browser's history, and
 * keeps each other file that the address names as the one picked, with no card open in its lane.
 * Where the file picked last is no longer a file of the repository, as once it's removed or moved,
 * it lets it go, with no card open, and the address names none, so the page asks for a file to pick
 * in place of failing.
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

// The heading that the page is to scroll to once the file that holds it shows, as a link to it
// asked, until it has.
const [landing, setLanding] = createSignal<{ path: string; fragment: string } | undefined>();

/**
 * Gives, under the router, where a link to a file of the repository leads: `href`, the page's
 * address that names the file at `path`, from the repository's top, keeping the token, as a link
 * opened in a tab of its own goes there; and `open`, which has the address name it, and the page
 * scroll to its heading `fragment`, where given, once it shows, as headingOn() gives it.
 */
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

/**
 * Gives, tracked, the heading of the file at `path` that a link asked the page to scroll to, or
 * undefined where none waits.
 */
export function headingOn(path: string): string | undefined {
  const now = landing();
  return now?.path === path ? now.fragment : undefined;
}

/** Lets go of the heading that waited, once the page has scrolled to it. */
export function landed(): void {
  setLanding(undefined);
}
