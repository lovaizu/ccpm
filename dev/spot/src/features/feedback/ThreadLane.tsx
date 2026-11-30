// How the threads of a file show in the lane at the right of the file: each a card beside its
// element, the file's own at the lane's top beside its path; at most one open, as the panel where
// the user reads Claude Code's answers and replies, and the others folded to a row, of an element's
// threads the open one first and the rest folded under it; each row marked where its thread holds
// an answer that the user hasn't seen.
import { createMemo, For, Show } from "solid-js";
import Dot from "../../elements/Dot";
import { Fold, Folds } from "../../elements/Folds";
import Hint from "../../elements/Hint";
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
type Group = { key: string; top: number; threads: Thread[] };

/**
 * Shows `threads`, the threads on one file, each as a card in the lane beside the element that
 * `elementOf` gives for it, the line it shows on or 0 for the file's header, whose top lies
 * `topOf(element)` pixels below the lane's top. The thread `open` is open beside its element and
 * the others folded to their rows, or all folded where `open` is undefined. A press on a folded row
 * calls `onOpen` with its thread's id, and a press on the open row or the thread's Close calls it
 * with undefined. With no thread, the lane says where the threads will show.
 */
export default function ThreadLane(props: {
  threads: Thread[];
  elementOf: (thread: Thread) => number;
  topOf: (element: number) => number;
  open: string | undefined;
  onOpen: (id: string | undefined) => void;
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
        threads: [
          ...threads.filter((thread) => thread.id === props.open),
          ...threads.filter((thread) => thread.id !== props.open),
        ],
      }));
  });
  const anchor = () =>
    groups().find((group) => group.threads.some((thread) => thread.id === props.open))?.key;
  return (
    <aside class="px-2 pb-2 font-sans text-body" aria-label="Threads">
      <Show
        when={groups().length > 0}
        fallback={
          <Hint>Each comment that you send stays here as a thread, beside what it's about.</Hint>
        }
      >
        <Folds open={props.open} onOpen={(id) => props.onOpen(id)}>
          <Lane cards={groups()} anchor={anchor()}>
            {(group) => (
              <div class="flex flex-col gap-1">
                {/* Keyed by id, so a thread stays, with a draft in it, as the server tells a change. */}
                <For each={group().threads} keyed={(thread) => thread.id}>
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
            )}
          </Lane>
        </Folds>
      </Show>
    </aside>
  );
}
