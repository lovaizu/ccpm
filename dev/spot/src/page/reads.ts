// When something read of the repository is read again.
import { formatShortcut, isComposing, matchesShortcut } from "@ui-sdk/core";
import {
  type Accessor,
  createDeferred,
  createMemo,
  createSignal,
  onSettled,
  refresh,
  type Refreshable,
} from "solid-js";
import type { Diff, Keys, PullRequestFiles } from "../../../../plugins/spot/contract/reads";
import type { Client } from "../api/client";
import type { Changes } from "../app/changes";
import { showError } from "../elements/notices";
import type { KeyAction } from "../features/feedback/feedback";
import { useWords } from "../i18n/words";

type Answer<T> = { value: T } | { failed: unknown };

// Deferred, so that a read that's out again holds back nothing else that the page shows, as Solid
// holds each write made beside a pending memo until it lands. A failure is kept as an answer, as
// Solid 2.0.5 gives undefined from a deferred memo that's read again after it failed.
function createRead<T>(read: () => Promise<T>, options?: { lazy: true; unobserved: () => void }) {
  const target = createDeferred(
    (): Promise<Answer<T>> =>
      read().then(
        (value) => ({ value }),
        (failed: unknown) => ({ failed }),
      ),
    options,
  );
  const value = createMemo(
    () => {
      const answer = target();
      if ("failed" in answer) throw answer.failed;
      return answer.value;
    },
    { lazy: true },
  );
  return { value, target };
}

/** Each gives a memo that whoever calls it owns. */
export type Reads = {
  /** The files of the repository, or those that its pull request changes. */
  paths(onDiff: boolean): Accessor<string[]>;
  lines(path: Accessor<string>): Accessor<string[]>;
  diff(path: Accessor<string>): Accessor<Diff>;
  image(path: Accessor<string>): Accessor<Blob>;
  htmlAddress(path: Accessor<string>): Accessor<string>;
  /** One for the whole page, asked only while it shows, as each asking runs gh over the network. */
  pullRequest: Accessor<PullRequestFiles>;
  /**
   * A press while an input method composes, such as the Enter that confirms a conversion, does
   * none.
   */
  actionOf(event: KeyboardEvent): KeyAction | undefined;
  keysShown(): Record<KeyAction, string[]>;
};

export function makeReads(client: Client, changes: Changes): Reads {
  const t = useWords();
  // No key sends or breaks a line by Claude Code's keys until they're read, or where they can't be.
  const [keys, setKeys] = createSignal<Keys>({ submit: [], newline: [] });
  onSettled(() => {
    client.keys().then(
      (read) => setKeys(read),
      (error: unknown) => {
        /* istanbul ignore if -- keys() throws Error alone */
        if (!(error instanceof Error)) throw error;
        showError(new Error(t("notice.keysUnread", error.message)));
      },
    );
  });

  // Called where a component runs, so that the target loads again only while the component shows
  // it.
  function useReadAgain(
    target: Refreshable<unknown>,
    isStale: (changed: string | undefined) => boolean,
  ): void {
    onSettled(() =>
      changes.hear((changed) => {
        if (isStale(changed)) void refresh(target);
      }),
    );
  }

  function createReadOf<T>(path: Accessor<string>, read: () => Promise<T>): Accessor<T> {
    const { value, target } = createRead(read);
    useReadAgain(target, (changed) => changed === undefined || changed === path());
    return value;
  }

  // Solid tells when a memo loses its observers, not whether it has one.
  let isShown = false;
  const { value: pullRequest, target: asking } = createRead(
    () => {
      isShown = true;
      return client.pullRequest();
    },
    { lazy: true, unobserved: () => (isShown = false) },
  );
  // A change of any file may change the pull request's files. A refresh asked while the asking
  // before is out waits for it, then asks once for all the changes that came meanwhile.
  useReadAgain(asking, () => isShown);

  return {
    paths(onDiff) {
      // The pull request's files are read again of their own.
      if (onDiff) return createMemo(() => pullRequest().paths);
      const { value, target } = createRead(() => client.tree());
      useReadAgain(target, (changed) => changed === undefined);
      return value;
    },
    lines: (path) => createReadOf(path, () => client.lines(path())),
    diff(path) {
      const base = createMemo(() => pullRequest().base);
      return createReadOf(path, () => client.diff(base(), path()));
    },
    image: (path) => createReadOf(path, () => client.image(path())),
    htmlAddress(path) {
      const { value, target } = createRead(() => client.htmlAddress(path()));
      // A change of the file leaves its address, where the frame hears it itself.
      useReadAgain(target, (changed) => changed === undefined);
      return value;
    },
    pullRequest,
    actionOf(event) {
      if (isComposing(event)) return undefined;
      if (keys().submit.some((keystroke) => matchesShortcut(event, keystroke))) return "send";
      if (keys().newline.some((keystroke) => matchesShortcut(event, keystroke))) return "newline";
      return undefined;
    },
    keysShown: () => ({
      send: keys().submit.map((keystroke) => formatShortcut(keystroke)),
      newline: keys().newline.map((keystroke) => formatShortcut(keystroke)),
    }),
  };
}
