// How the threads of a file show in the lane at the right of the file: under the lane's header,
// which holds the plus that comments on the whole file and Clear comments, which deletes every
// thread of the file once the user agrees, each a card beside its element, the file's
// own at the lane's top, the new comment's form among them as a card of its own; at most one thread
// open, as the panel where the user reads Claude Code's answers and replies, and the others folded
// to a row, of an element's threads the open one first and the rest folded under it; each row
// marked where its thread holds an answer that the user hasn't seen.
import type { JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import Button from "../../elements/Button";
import Confirm, { createAsker } from "../../elements/Confirm";
import Dot from "../../elements/Dot";
import { Fold, Folds } from "../../elements/Folds";
import Hint from "../../elements/Hint";
import IconButton from "../../elements/IconButton";
import { Plus } from "../../elements/Icons";
import Lane from "../../elements/Lane";
import PaneHeader from "../../elements/PaneHeader";
import { t } from "../../i18n/language";
import { hasUnseenAnswer, resolveAll, type Thread } from "../../state/feedback";
import { showError } from "../../state/notices";
import { anchorOf, cardsOf, groupsOf, threadsOf } from "./cards";
import { nameOf } from "./place";
import ThreadChat from "./ThreadChat";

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
          {t("lane.newAnswer")}
        </span>
      </Show>
    </span>
  );
}

// The question that Clear comments asks before it deletes `count` threads of the file at `path`.
function questionOf(count: number, path: string) {
  return {
    title: t("lane.askTitle", count),
    description: t("lane.askDoes", path),
    agree: t("lane.clear"),
  };
}

// The room at the lane's sides, for its header and its cards alike: clear of the border at its
// left, and at its right of the page's edge and of a scrollbar that lies over it, as a Mac's does,
// which takes up to 16 pixels.
const SIDES = "pr-8 pl-3";

/**
 * Shows `threads`, the threads on the file that `file` names, each as a card in the lane beside the
 * element that `elementOf` gives for it, the line it shows on or 0 for the file's header, whose top
 * lies `topOf(element)` pixels below the lane's top. The thread `open` is open beside its element
 * and the others folded to their rows, or all folded where `open` is undefined. `form.view`, where
 * `form` is given, is a card of its own beside `form.element`, before that element's threads. A
 * press on a folded row calls `onOpen` with its thread's id, and a press on the open row or on its
 * fold mark, named Collapse thread, calls it with undefined. The lane's header, a pane's header as
 * the file's beside it is, lies over the lane's top. Where
 * `file` is given, the header holds a plus, named Comment on the file, that calls
 * `file.onCommentOnFile`, and, while the lane holds a thread, Clear comments, which asks the user
 * whether to delete them all, saying how many, and takes each off the page once they agree,
 * notifying them of why where any stays. With no thread and no form, the lane says where the
 * threads will show. The lane keeps room at its right for a scrollbar that lies over it, as a
 * Mac's does.
 */
export default function ThreadLane(props: {
  file?: { path: string; onCommentOnFile: () => void };
  threads: Thread[];
  elementOf: (thread: Thread) => number;
  topOf: (element: number) => number;
  open: string | undefined;
  onOpen: (id: string | undefined) => void;
  form: { element: number; view: JSX.Element } | undefined;
}) {
  const groups = createMemo(() =>
    groupsOf(props.threads, props.elementOf, props.topOf, props.open),
  );
  const cards = createMemo(() => {
    const form = props.form;
    return cardsOf(
      groups(),
      form === undefined ? undefined : { element: form.element, top: props.topOf(form.element) },
    );
  });
  const asker = createAsker();
  const clearFile = async (path: string) => {
    const ids = props.threads.map((thread) => thread.id);
    if (!(await asker(questionOf(ids.length, path)))) return;
    await resolveAll(ids).catch(showError);
  };
  return (
    <aside class="h-full font-sans text-body" aria-label={t("lane.threads")}>
      {/* Over the lane's top, taking no room, so each card stays beside its element. */}
      <PaneHeader class={["-mb-10 gap-2 bg-canvas", SIDES]}>
        <Show when={props.file}>
          {(file) => (
            <>
              <IconButton label={t("lane.commentOnFile")} onClick={() => file().onCommentOnFile()}>
                <Plus />
              </IconButton>
              <span class="flex-1" />
              <Show when={props.threads.length > 0}>
                <Button
                  small
                  onClick={() => clearFile(file().path)}
                  pendingAnnouncement={t("lane.clearing")}
                >
                  {t("lane.clear")}
                </Button>
              </Show>
            </>
          )}
        </Show>
      </PaneHeader>
      <Confirm asker={asker} />
      <Show
        when={cards().length > 0}
        fallback={
          <div class="pt-10">
            <Hint>{t("lane.empty")}</Hint>
          </div>
        }
      >
        <div class={SIDES}>
          <Folds open={props.open} onOpen={(id) => props.onOpen(id)}>
            <Lane cards={cards()} anchor={anchorOf(groups(), props.open, props.form !== undefined)}>
              {(card) => (
                <Show when={card().kind === "threads"} fallback={props.form?.view}>
                  <div class="flex flex-col gap-1">
                    {/* Keyed by id, so a thread stays, with a draft in it, as the server tells a
                        change. */}
                    <For each={threadsOf(card())} keyed={(thread) => thread.id}>
                      {(thread) => (
                        <Fold
                          value={thread().id}
                          title={<Row thread={thread()} />}
                          foldLabel={t("lane.fold")}
                          onFold={() => props.onOpen(undefined)}
                        >
                          <ThreadChat thread={thread()} open={thread().id === props.open} />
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
