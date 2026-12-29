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
import { showError } from "../elements/notices/notices";
import type { KeyAction } from "../features/feedback/feedback";
import { useWords } from "../i18n/words";

type Answer<T> = { value: T } | { failed: unknown };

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

export type Reads = {
  paths(onDiff: boolean): Accessor<string[]>;
  lines(path: Accessor<string>): Accessor<string[]>;
  diff(path: Accessor<string>): Accessor<Diff>;
  image(path: Accessor<string>): Accessor<Blob>;
  htmlAddress(path: Accessor<string>): Accessor<string>;
  pullRequest: Accessor<PullRequestFiles>;
  actionOf(event: KeyboardEvent): KeyAction | undefined;
  keysShown(): Record<KeyAction, string[]>;
};

export function makeReads(client: Client, changes: Changes): Reads {
  const t = useWords();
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

  let isPullRequestShown = false;
  const { value: pullRequest, target: asking } = createRead(
    () => {
      isPullRequestShown = true;
      return client.pullRequest();
    },
    { lazy: true, unobserved: () => (isPullRequestShown = false) },
  );
  useReadAgain(asking, () => isPullRequestShown);

  return {
    paths(onDiff) {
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
