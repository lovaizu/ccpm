// Where the user stands: the address, and what is kept of it, so that a reload, or the page of the
// server's next run, goes on where the user left off.
import { useSearchParams } from "@solidjs/router";
import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
  untrack,
} from "solid-js";
import type { Open, View } from "../../../../plugins/spot/contract/view";
import type { FileLinks } from "../elements/Markdown";

type Mode = "local" | "pr";

/** Whether the repository holds the file. */
export type IsFile = (path: string) => Promise<boolean>;

export type ViewState = {
  /** The file that the address names. */
  picked: Accessor<string | undefined>;
  pick(path: string): void;
  close(): void;
  mode: Accessor<Mode>;
  chooseMode(mode: Mode): void;
  rendered: Accessor<boolean>;
  setRendered(on: boolean): void;
  /** The open card, undefined while the page still finds out whether the kept file is there. */
  card: Accessor<Open | undefined>;
  setCard(card: Open | undefined): void;
  translated: Accessor<boolean>;
  setTranslated(on: boolean): void;
  isSeen(message: string): boolean;
  see(messages: string[]): void;
  /** The messages of threads now gone are forgotten, as the server keeps no more than shows. */
  keepSeen(messages: string[]): void;
  /** For a server that lacks each change that the user made while the link was down. */
  resend(messages: string[]): void;
  /** The heading that a followed link names in the file at `path`, until the page landed there. */
  headingOn(path: string): string | undefined;
  landed(): void;
  links: FileLinks;
};

function textOf({ seen, picked, rendered, mode, open }: View): string {
  return JSON.stringify([seen, picked, rendered, mode, open]);
}

export function makeView(kept: View, keep: (view: View) => void, isFile: IsFile): ViewState {
  const [search, setSearch] = useSearchParams();
  const named = () => (typeof search.path === "string" ? search.path : undefined);
  const picked = createMemo(named);
  const mode = createMemo((): Mode => (search.mode === "pr" ? "pr" : "local"));

  // The kept file that the address doesn't name, while the page finds out whether it's there.
  let sought = untrack(picked) === undefined ? kept.picked : undefined;
  const [isGone, setGone] = createSignal(false);
  const isSeeking = () => {
    if (picked() !== undefined || isGone()) sought = undefined;
    return sought !== undefined;
  };
  // The kept PR takes the place of Local only the first time, as the page opens, so that a later
  // Local, chosen or reached by a step back, holds.
  let opensInPr = kept.mode === "pr" && untrack(mode) === "local";
  const keptMode = () => {
    if (mode() === "pr") opensInPr = false;
    return opensInPr || mode() === "pr" ? "pr" : undefined;
  };

  // The kept card opens with its file, and is gone once another file shows.
  let hasLeft = false;
  const [card, setCard] = createSignal<Open | undefined>(() => {
    const path = picked();
    if (isGone()) return undefined;
    if (path === undefined && isSeeking()) return undefined;
    if (path !== kept.picked) hasLeft = true;
    return hasLeft ? undefined : kept.open;
  });
  // Off again as another file or mode shows.
  const [translated, setTranslated] = createSignal(() => {
    picked();
    mode();
    return false;
  });
  const [seen, setSeen] = createSignal(kept.seen);
  const [rendered, setRendered] = createSignal(kept.rendered);

  const view = createMemo((): View => {
    const isSought = isSeeking();
    const file = isSought ? kept.picked : picked();
    const open = isSought ? kept.open : card();
    const inPr = keptMode();
    const isRendered = rendered();
    return {
      seen: seen(),
      ...(file !== undefined && { picked: file }),
      ...(isRendered !== undefined && { rendered: isRendered }),
      ...(inPr !== undefined && { mode: inPr }),
      ...(open !== undefined && { open }),
    };
  });
  let sent = textOf(kept);
  const send = (next: View) => {
    sent = textOf(next);
    keep(next);
  };
  createEffect(view, (next) => {
    if (textOf(next) !== sent) send(next);
  });

  onSettled(() => {
    if (opensInPr) setSearch({ mode: "pr" }, { replace: true });
    const path = sought;
    if (path === undefined) return;
    void isFile(path).then(
      (is) => {
        // The user may have picked a file while the answer came.
        if (untrack(named) !== undefined) return;
        if (is) setSearch({ path }, { replace: true });
        else setGone(true);
      },
      // The file tree, which asks for the same paths, shows why they didn't come.
      () => undefined,
    );
  });

  const [landing, setLanding] = createSignal<{ path: string; fragment: string } | undefined>();
  const notSeen = (messages: string[], known: readonly string[]) =>
    messages.some((id) => !known.includes(id));
  // What the user has seen, built on each change that the signal doesn't give yet.
  let seenNow = kept.seen;
  const keepSeenNow = (next: string[]) => {
    seenNow = next;
    setSeen(next);
  };
  const cutTo = (messages: string[]) => {
    const present = seenNow.filter((id) => messages.includes(id));
    if (present.length < seenNow.length) keepSeenNow(present);
  };

  return {
    picked,
    pick: (path) => setSearch({ path }),
    close: () => setSearch({ path: undefined }),
    mode,
    chooseMode: (next) => setSearch({ mode: next === "pr" ? "pr" : undefined }),
    rendered: () => rendered() !== false,
    setRendered: (on) => setRendered(on),
    card,
    setCard: (next) => setCard(() => next),
    translated,
    setTranslated: (on) => setTranslated(on),
    isSeen: (id) => seen().includes(id),
    see(messages) {
      if (notSeen(messages, seenNow)) keepSeenNow([...new Set([...seenNow, ...messages])]);
    },
    keepSeen: cutTo,
    resend(messages) {
      cutTo(messages);
      send({ ...untrack(view), seen: seenNow });
    },
    headingOn(path) {
      const now = landing();
      return now?.path === path ? now.fragment : undefined;
    },
    landed: () => setLanding(undefined),
    links: {
      href: (path) => `?${new URLSearchParams({ path }).toString()}${location.hash}`,
      open(path, fragment) {
        setLanding(fragment === undefined ? undefined : { path, fragment });
        setSearch({ path });
      },
    },
  };
}
