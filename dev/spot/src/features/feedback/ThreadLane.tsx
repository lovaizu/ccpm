// How the threads of a file show in the lane at the right of the file: while none is open and no
// comment is being written, as a column of speech bubbles, one beside each element that has threads,
// with their count; else as cards, each beside its element, the file's own at the lane's top beside
// its path, the new comment's form among them as a card of its own, at most one thread open, as the
// panel where the user reads Claude Code's answers and replies, and the others folded to a row, of
// an element's threads the open one first and the rest folded under it; each bubble and row marked
// where a thread holds an answer that the user hasn't seen.
import type { JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import Dot from "../../elements/Dot";
import { Fold, Folds } from "../../elements/Folds";
import Lane from "../../elements/Lane";
import Mark from "../../elements/Mark";
import { hasUnseenAnswer, type Thread } from "../../state/feedback";
import { nameOf } from "./place";
import ThreadPanel from "./ThreadPanel";

// A thread's row: the place it's on and the start of its comment, and whether it holds an answer
// that the user hasn't seen.
function Row(props: { thread: Thread }) {
  return (
    <span class="flex min-w-0 flex-1 items-center gap-2 py-2">
      <span class="shrink-0 font-semibold">{nameOf(props.thread.lines)}</span>
      <span class="min-w-0 flex-1 truncate font-normal text-ink-muted">
        {props.thread.exchanges[0]?.comment}
      </span>
      <Show when={hasUnseenAnswer(props.thread)}>
        <span class="flex shrink-0 items-center gap-1 font-semibold text-spot">
          <Dot />
          New answer
        </span>
      </Show>
    </span>
  );
}

// The threads on one element, under the key of its line, 0 for the file, with the top of the
// element, the open one first and the others in the order they were opened.
type Group = { key: string; top: number; element: number; threads: Thread[] };

// A card of the lane while it's wide: an element's threads, or the new comment's form.
type Card = (Group & { kind: "threads" }) | { kind: "form"; key: string; top: number };

// The threads that `card` holds, none for the form's.
function threadsOf(card: Card): Thread[] {
  return card.kind === "threads" ? card.threads : [];
}

// The thread of `threads` that opens as the user presses their bubble: the newest with an answer
// they haven't seen, or else the newest.
function firstOf(threads: Thread[]): Thread | undefined {
  return threads.findLast(hasUnseenAnswer) ?? threads.at(-1);
}

// Gives `line 5` for the element on line 5, or `the file` for 0, the file's header.
function nameOfElement(element: number): string {
  return nameOf(element === 0 ? undefined : { start: element, end: element });
}

// The bubble of an element's `threads`, its label telling screen readers their count and how many
// hold an answer that the user hasn't seen.
function ElementMark(props: { group: Group; onOpen: (id: string) => void }) {
  const count = () => props.group.threads.length;
  const unseen = () => props.group.threads.filter(hasUnseenAnswer).length;
  const label = () =>
    [
      `${count()} ${count() === 1 ? "thread" : "threads"} on ${nameOfElement(props.group.element)}`,
      ...(unseen() > 0 ? [`${unseen()} with an answer you haven't seen`] : []),
    ].join(", ");
  return (
    <div class="flex justify-center">
      <Mark
        count={count()}
        label={label()}
        unseen={unseen() > 0}
        onClick={() => {
          const first = firstOf(props.group.threads);
          if (first !== undefined) props.onOpen(first.id);
        }}
      />
    </div>
  );
}

/**
 * Shows `threads`, the threads on one file, beside the element that `elementOf` gives for each, the
 * line it shows on or 0 for the file's header, whose top lies `topOf(element)` pixels below the
 * lane's top. While `open` and `form` are undefined, each element that has threads shows as a
 * speech bubble with their count, and a press on it calls `onOpen` with the id of the newest of
 * them that holds an answer the user hasn't seen, or else of the newest. Otherwise, each thread is
 * a card: the thread `open` open beside its element and the others folded to their rows, and
 * `form.view`, where `form` is given, a card of its own beside `form.element`, before that
 * element's threads. A press on a folded row calls `onOpen` with its thread's id, and a press on
 * the open row or the thread's Close calls it with undefined.
 */
export default function ThreadLane(props: {
  threads: Thread[];
  elementOf: (thread: Thread) => number;
  topOf: (element: number) => number;
  open: string | undefined;
  onOpen: (id: string | undefined) => void;
  form: { element: number; view: JSX.Element } | undefined;
}) {
  const groups = createMemo((): Group[] => {
    const byElement = new Map<number, Thread[]>();
    for (const thread of props.threads) {
      const element = props.elementOf(thread);
      byElement.set(element, [...(byElement.get(element) ?? []), thread]);
    }
    return [...byElement.entries()]
      .sort(([one], [other]) => one - other)
      .map(([element, threads]) => ({
        key: String(element),
        top: props.topOf(element),
        element,
        threads: [
          ...threads.filter((thread) => thread.id === props.open),
          ...threads.filter((thread) => thread.id !== props.open),
        ],
      }));
  });
  const cards = createMemo((): Card[] => {
    const all: Card[] = groups().map((group) => ({ ...group, kind: "threads" }));
    const form = props.form;
    if (form === undefined) return all;
    const at = all.findIndex((card) => card.kind === "threads" && card.element >= form.element);
    const card: Card = { kind: "form", key: "form", top: props.topOf(form.element) };
    return at === -1 ? [...all, card] : [...all.slice(0, at), card, ...all.slice(at)];
  });
  const anchor = () =>
    props.form === undefined
      ? groups().find((group) => group.threads.some((thread) => thread.id === props.open))?.key
      : "form";
  return (
    <aside class="font-sans text-body" aria-label="Threads">
      <Show
        when={props.open !== undefined || props.form !== undefined}
        fallback={
          <Lane cards={groups()} anchor={undefined}>
            {(group) => <ElementMark group={group()} onOpen={(id) => props.onOpen(id)} />}
          </Lane>
        }
      >
        {/* Clear of the border at its left, and of the page's edge at its right. */}
        <div class="pr-4 pl-3">
          <Folds open={props.open} onOpen={(id) => props.onOpen(id)}>
            <Lane cards={cards()} anchor={anchor()}>
              {(card) => (
                <Show when={card().kind === "threads"} fallback={props.form?.view}>
                  <div class="flex flex-col gap-1">
                    {/* Keyed by id, so a thread stays, with a draft in it, as the server tells a
                        change. */}
                    <For each={threadsOf(card())} keyed={(thread) => thread.id}>
                      {(thread) => (
                        <Fold value={thread().id} title={<Row thread={thread()} />}>
                          <ThreadPanel
                            thread={thread()}
                            open={thread().id === props.open}
                            onClose={() => props.onOpen(undefined)}
                          />
                        </Fold>
                      )}
                    </For>
                  </div>
                </Show>
              )}
            </Lane>
          </Folds>
        </div>
      </Show>
    </aside>
  );
}
