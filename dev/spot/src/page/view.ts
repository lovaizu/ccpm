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
import type { FileLinks } from "../elements/markdownView/Markdown";

type Mode = "local" | "pr";

export type IsFile = (path: string) => Promise<boolean>;

export type ViewState = {
  picked: Accessor<string | undefined>;
  pick(path: string): void;
  close(): void;
  mode: Accessor<Mode>;
  chooseMode(mode: Mode): void;
  rendered: Accessor<boolean>;
  setRendered(on: boolean): void;
  card: Accessor<Open | undefined>;
  setCard(card: Open | undefined): void;
  translated: Accessor<boolean>;
  setTranslated(on: boolean): void;
  isSeen(message: string): boolean;
  see(messages: string[]): void;
  keepSeen(messages: string[]): void;
  resend(messages: string[]): void;
  headingOn(path: string): string | undefined;
  landed(): void;
  links: FileLinks;
};

function textOf(view: View): string {
  return JSON.stringify(Object.entries(view).sort(([one], [other]) => one.localeCompare(other)));
}

export function makeView(kept: View, keep: (view: View) => void, isFile: IsFile): ViewState {
  const [search, setSearch] = useSearchParams();
  const named = () => (typeof search.path === "string" ? search.path : undefined);
  const picked = createMemo(named);
  const mode = createMemo((): Mode => (search.mode === "pr" ? "pr" : "local"));

  let keptFileSought = untrack(picked) === undefined ? kept.picked : undefined;
  const [isGone, setGone] = createSignal(false);
  const isSeeking = () => {
    if (picked() !== undefined || isGone()) keptFileSought = undefined;
    return keptFileSought !== undefined;
  };
  let opensInPr = kept.mode === "pr" && untrack(mode) === "local";
  const keptMode = () => {
    if (mode() === "pr") opensInPr = false;
    return opensInPr || mode() === "pr" ? "pr" : undefined;
  };

  let hasLeftKeptFile = false;
  const [card, setCard] = createSignal<Open | undefined>(() => {
    const path = picked();
    if (isGone()) return undefined;
    if (path === undefined && isSeeking()) return undefined;
    if (path !== kept.picked) hasLeftKeptFile = true;
    return hasLeftKeptFile ? undefined : kept.open;
  });
  const [translated, setTranslated] = createSignal(() => {
    picked();
    mode();
    return false;
  });
  const [seen, setSeen] = createSignal(kept.seen);
  const [rendered, setRendered] = createSignal(kept.rendered);

  const isSame = (a: View, b: View) => textOf(a) === textOf(b);
  const computeView = (): View => {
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
  };
  const view = createMemo(computeView, { equals: isSame });
  createEffect(view, (next, before) => {
    if (before !== undefined || !isSame(next, kept)) keep(next);
  });

  onSettled(() => {
    if (opensInPr) setSearch({ mode: "pr" }, { replace: true });
    const path = keptFileSought;
    if (path === undefined) return;
    void isFile(path).then(
      (is) => {
        if (untrack(named) !== undefined) return;
        if (is) setSearch({ path }, { replace: true });
        else setGone(true);
      },
      () => undefined,
    );
  });

  const [landing, setLanding] = createSignal<{ path: string; fragment: string } | undefined>();
  const notSeen = (messages: string[], known: readonly string[]) =>
    messages.some((id) => !known.includes(id));
  const cutTo = (messages: string[]) =>
    setSeen((now) => {
      const present = now.filter((id) => messages.includes(id));
      return present.length < now.length ? present : now;
    });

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
      setSeen((now) => (notSeen(messages, now) ? [...new Set([...now, ...messages])] : now));
    },
    keepSeen: cutTo,
    resend(messages) {
      const present = cutTo(messages);
      keep({ ...untrack(view), seen: present });
    },
    headingOn(path) {
      const now = landing();
      return now?.path === path ? now.fragment : undefined;
    },
    landed: () => setLanding(undefined),
    links: {
      newTabHref: (path) => `?${new URLSearchParams({ path }).toString()}${location.hash}`,
      open(path, fragment) {
        setLanding(fragment === undefined ? undefined : { path, fragment });
        setSearch({ path });
      },
    },
  };
}
