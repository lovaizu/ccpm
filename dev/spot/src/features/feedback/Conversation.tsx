// How the threads of one element show in the conversation pane at the right of the file: one row
// for each thread, in the order they were opened, the one that the user focuses open and the others
// folded, each row marked where its thread holds an answer that the user hasn't seen.
import { For, Show } from "solid-js";
import { Fold, Folds } from "../../elements/Folds";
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
        <span class="flex shrink-0 items-center gap-1 font-semibold text-pencil">
          <span class="size-2 rounded-full bg-pencil" aria-hidden="true" />
          New answer
        </span>
      </Show>
    </span>
  );
}

/**
 * Shows `threads`, all on the element named `element`, such as `line 9` or `the file`, the thread
 * `focused` open and the others folded to their rows. A press on a folded row calls `onFocus` with
 * its thread's id. A thread's Close calls `onClose`.
 */
export default function Conversation(props: {
  element: string;
  threads: Thread[];
  focused: string;
  onFocus: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <aside class="font-sans text-body" aria-label={`Conversation on ${props.element}`}>
      <h2 class="border-b border-rule px-3 py-2 font-semibold">Threads on {props.element}</h2>
      <Folds open={props.focused} onOpen={(id) => props.onFocus(id)}>
        {/* Keyed by id, so a thread stays, with a draft in it, as the server tells a change. */}
        <For each={props.threads} keyed={(thread) => thread.id}>
          {(thread) => (
            <Fold value={thread().id} title={<Row thread={thread()} />}>
              <ThreadPanel
                thread={thread()}
                open={thread().id === props.focused}
                onClose={() => props.onClose()}
              />
            </Fold>
          )}
        </For>
      </Folds>
    </aside>
  );
}
