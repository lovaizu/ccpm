// How the threads of a file show in the lane at the right of the file, or with no file open the
// questions on no file: under the lane's header, which holds the plus that comments on the whole
// file, or with no file open asks Claude Code a question, and Clear comments, which deletes every
// thread of the lane once the user agrees, each a card beside its element, the file's own and the
// questions at the lane's top, the new comment's form among them as a card of its own; at most one thread
// open, as the panel where the user reads Claude Code's answers and replies, and the others folded
// to a row, of an element's threads the open one first and the rest folded under it; each row
// marked where its thread holds an answer that the user hasn't seen; and at the lane's top and
// bottom edges, while threads lie out of view that way, an arrow with their count that goes to the
// nearest.
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import Button from "../../elements/Button";
import Confirm, { createAsker } from "../../elements/Confirm";
import Dot from "../../elements/Dot";
import { Fold, Folds } from "../../elements/Folds";
import Hint from "../../elements/Hint";
import IconButton from "../../elements/IconButton";
import { ArrowDown, ArrowUp, Plus } from "../../elements/Icons";
import Lane from "../../elements/Lane";
import PaneHeader from "../../elements/PaneHeader";
import { t } from "../../i18n/language";
import { hasUnseenAnswer, resolveAll, type Thread } from "../../state/feedback";
import { showError } from "../../state/notices";
import { anchorOf, cardsOf, groupsOf, threadsOf } from "./cards";
import { beyondOf, type View } from "./edges";
import { nameOf } from "./place";
import ThreadChat from "./ThreadChat";

// A thread's row: the place it's on, where it's on a file, and the start of its comment, and
// whether it holds an answer that the user hasn't seen.
function Row(props: { thread: Thread }) {
  return (
    <span class="flex min-w-0 flex-1 items-center gap-2 py-2">
      <Show when={props.thread.path !== undefined}>
        <span class="shrink-0 font-semibold">{nameOf(props.thread.lines)}</span>
      </Show>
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

// The question that Clear comments asks before it deletes `count` threads of the file at `path`, or
// the questions on no file where `path` is undefined.
function questionOf(count: number, path: string | undefined) {
  return {
    title: t("lane.askTitle", count),
    description: path === undefined ? t("lane.askDoesQuestions") : t("lane.askDoes", path),
    agree: t("lane.clear"),
  };
}

// The room at the lane's sides, for its header and its cards alike: clear of the border at its
// left, and at its right of the page's edge and of a scrollbar that lies over it, as a Mac's does,
// which takes up to 16 pixels.
const SIDES = "pr-8 pl-3";

// Where each edge of the part of the lane that shows stays as the file scrolls, the top one under
// the lane's header, and where its arrow lies within it.
const EDGE_PLACES = {
  top: { edge: "top-10", arrow: "top-2" },
  bottom: { edge: "bottom-0 mt-auto", arrow: "bottom-2" },
};

// An edge of the part of the lane that shows, at its `side`, which takes no room, holding, while
// `count` threads lie out of view that way, an arrow showing the count, named by `label`, which
// calls `onClick`.
function Edge(props: {
  side: keyof typeof EDGE_PLACES;
  ref: (element: HTMLDivElement) => void;
  count: number;
  label: string;
  onClick: () => void;
  children: JSX.Element;
}) {
  return (
    <div
      ref={props.ref}
      class={[
        "sticky z-10 h-0",
        EDGE_PLACES[props.side].edge,
        // Centered over the cards, clear of the room at the lane's sides.
        SIDES,
      ]}
    >
      <Show when={props.count > 0}>
        <div class={["absolute inset-x-0 flex justify-center", EDGE_PLACES[props.side].arrow]}>
          <IconButton raised label={props.label} code={String(props.count)} onClick={props.onClick}>
            {props.children}
          </IconButton>
        </div>
      </Show>
    </div>
  );
}

/**
 * Shows `threads`, the threads on the file at `path`, or the questions on no file where `path` is
 * undefined, each as a card in the lane beside the
 * element that `elementOf` gives for it, the line it shows on or 0 for the file's header, whose top
 * lies `topOf(element)` pixels below the lane's top. The thread `open` is open beside its element
 * and the others folded to their rows, or all folded where `open` is undefined. `form.view`, where
 * `form` is given, is a card of its own beside `form.element`, before that element's threads. A
 * press on a folded row calls `onOpen` with its thread's id, and a press on the open row or on its
 * fold mark, named Collapse thread, calls it with undefined. The lane's header, a pane's header as
 * the file's beside it is, lies over the lane's top while the lane holds a card. The header holds a
 * plus that calls `onPick`, named Comment on the file, as the whole file picked to comment on, or
 * Ask Claude Code where `path` is undefined, and, while the lane holds a thread, Clear comments,
 * which asks the user whether to delete them all, saying how many, and takes each off the page once
 * they agree, notifying them of why where any stays. With no thread and no form, the lane says
 * under its header where the threads will show, or, where `path` is undefined, how to ask. The lane keeps room at its right for a scrollbar that lies
 * over it, as a Mac's does. While threads lie above the part of the lane that shows, by where
 * their elements start, an arrow up under the lane's header shows how many, named Previous thread
 * on hover, and while threads lie below it, an arrow down at its bottom; a press on either calls
 * `onOpen` with the first thread on the nearest element that way, the open one where it lies
 * there, and scrolls the page as little as it takes to show that element's card.
 */
export default function ThreadLane(props: {
  path: string | undefined;
  onPick: () => void;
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
  // The edges of the part of the lane that shows, and that part, measured as the page scrolls or
  // the window changes its size.
  let aside: HTMLElement | undefined;
  let topEdge: HTMLDivElement | undefined;
  let bottomEdge: HTMLDivElement | undefined;
  const [view, setView] = createSignal<View>({ top: 0, bottom: 0 });
  const measure = () => {
    if (aside === undefined || topEdge === undefined || bottomEdge === undefined) return;
    const from = aside.getBoundingClientRect().top;
    setView({
      top: topEdge.getBoundingClientRect().top - from,
      bottom: bottomEdge.getBoundingClientRect().bottom - from,
    });
  };
  onSettled(() => {
    measure();
    // Captured, as the page scrolls in a pane, whose scroll doesn't bubble.
    document.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    return () => {
      document.removeEventListener("scroll", measure, { capture: true });
      window.removeEventListener("resize", measure);
    };
  });
  const beyond = createMemo(() => beyondOf(groups(), view()));
  // The box of each element's card, by its key, to scroll to.
  const boxes = new Map<string, HTMLElement>();
  const reach = (group: { key: string; threads: Thread[] } | undefined) => {
    const id = group?.threads[0]?.id;
    if (group === undefined || id === undefined) return;
    props.onOpen(id);
    // Once the card has opened, as the lane lays it out where it's open.
    requestAnimationFrame(() => boxes.get(group.key)?.scrollIntoView({ block: "nearest" }));
  };
  const asker = createAsker();
  const clear = async () => {
    const ids = props.threads.map((thread) => thread.id);
    if (!(await asker(questionOf(ids.length, props.path)))) return;
    await resolveAll(ids).catch(showError);
  };
  return (
    <aside
      ref={aside}
      class="flex h-full flex-col font-sans text-body"
      aria-label={t("lane.threads")}
    >
      {/* Over the lane's top while it holds a card, so each card stays beside its element. */}
      <PaneHeader overlay={cards().length > 0} class={["gap-2 bg-canvas", SIDES]}>
        <IconButton
          label={props.path === undefined ? t("lane.ask") : t("lane.commentOnFile")}
          onClick={() => props.onPick()}
        >
          <Plus />
        </IconButton>
        <span class="flex-1" />
        <Show when={props.threads.length > 0}>
          <Button small onClick={clear} pendingAnnouncement={t("lane.clearing")}>
            {t("lane.clear")}
          </Button>
        </Show>
      </PaneHeader>
      <Edge
        side="top"
        ref={(element) => (topEdge = element)}
        count={beyond().above.count}
        label={t("lane.above", beyond().above.count)}
        onClick={() => reach(beyond().above.nearest)}
      >
        <ArrowUp />
      </Edge>
      <Confirm asker={asker} />
      <Show
        when={cards().length > 0}
        fallback={<Hint>{props.path === undefined ? t("lane.noQuestion") : t("lane.empty")}</Hint>}
      >
        <div class={SIDES}>
          <Folds open={props.open} onOpen={(id) => props.onOpen(id)}>
            <Lane cards={cards()} anchor={anchorOf(groups(), props.open, props.form !== undefined)}>
              {(card) => (
                <Show when={card().kind === "threads"} fallback={props.form?.view}>
                  <div
                    ref={(element) => boxes.set(card().key, element)}
                    class="flex scroll-mt-20 scroll-mb-12 flex-col gap-1"
                  >
                    {/* Keyed by id, so a thread stays, with a draft in it, as the server tells a
                        change. */}
                    <For each={threadsOf(card())} keyed={(thread) => thread.id}>
                      {(thread) => (
                        <Fold
                          value={thread().id}
                          title={<Row thread={thread()} />}
                          foldLabel={t("lane.fold")}
                          onOpen={(id) => props.onOpen(id)}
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
      <Edge
        side="bottom"
        ref={(element) => (bottomEdge = element)}
        count={beyond().below.count}
        label={t("lane.below", beyond().below.count)}
        onClick={() => reach(beyond().below.nearest)}
      >
        <ArrowDown />
      </Edge>
    </aside>
  );
}
