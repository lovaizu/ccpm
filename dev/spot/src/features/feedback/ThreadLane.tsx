// How the threads of a file show in the lane at the right of the file: under the lane's header,
// which holds the plus that comments on the whole file, each a card beside its element, the file's
// own at the lane's top, the new comment's form among them as a card of its own; at most one thread
// open, as the panel where the user reads Claude Code's answers and replies, and the others folded
// to a row, of an element's threads the open one first and the rest folded under it; each row
// marked where its thread holds an answer that the user hasn't seen.
import type { JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import Dot from "../../elements/Dot";
import { Fold, Folds } from "../../elements/Folds";
import Hint from "../../elements/Hint";
import IconButton from "../../elements/IconButton";
import { Plus } from "../../elements/Icons";
import Lane from "../../elements/Lane";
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

// A card of the lane: an element's threads, or the new comment's form.
type Card = (Group & { kind: "threads" }) | { kind: "form"; key: string; top: number };

// The threads that `card` holds, none for the form's.
function threadsOf(card: Card): Thread[] {
  return card.kind === "threads" ? card.threads : [];
}

/**
 * Shows `threads`, the threads on one file, each as a card in the lane beside the element that
 * `elementOf` gives for it, the line it shows on or 0 for the file's header, whose top lies
 * `topOf(element)` pixels below the lane's top. The thread `open` is open beside its element and
 * the others folded to their rows, or all folded where `open` is undefined. `form.view`, where
 * `form` is given, is a card of its own beside `form.element`, before that element's threads. A
 * press on a folded row calls `onOpen` with its thread's id, and a press on the open row or the
 * thread's Close calls it with undefined. The lane's header, which sticks at the top as the file
 * scrolls, 40 pixels tall, as the file's header beside it, lies over the lane's top, and its plus,
 * named Comment on the file, calls `onCommentOnFile`. With no thread and no form, the lane says
 * where the threads will show.
 */
export default function ThreadLane(props: {
  threads: Thread[];
  elementOf: (thread: Thread) => number;
  topOf: (element: number) => number;
  open: string | undefined;
  onOpen: (id: string | undefined) => void;
  onCommentOnFile: () => void;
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
    <aside class="h-full font-sans text-body" aria-label="Threads">
      {/* Over the lane's top, taking no room, so each card stays beside its element. */}
      <div class="sticky top-0 z-20 -mb-10 flex h-10 items-center border-b border-rule bg-canvas pr-4 pl-3">
        <IconButton label="Comment on the file" onClick={() => props.onCommentOnFile()}>
          <Plus />
        </IconButton>
      </div>
      <Show
        when={cards().length > 0}
        fallback={
          <div class="pt-10">
            <Hint>Each comment that you send stays here as a thread, beside what it's about.</Hint>
          </div>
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
