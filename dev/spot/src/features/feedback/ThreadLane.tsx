// How the threads of a file, or with no file open the questions on no file, show in the lane at the
// right of the file: each a card beside its element, at most one open, and an arrow at each edge to
// the threads out of view that way.
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Match, onSettled, Show, Switch } from "solid-js";
import Button from "../../elements/Button";
import Confirm, { createAsker } from "../../elements/Confirm";
import Dot from "../../elements/Dot";
import { Fold, Folds } from "../../elements/Folds";
import IconButton from "../../elements/IconButton";
import { ArrowDown, ArrowUp, Plus } from "../../elements/Icons";
import Lane from "../../elements/Lane";
import PaneHeader from "../../elements/PaneHeader";
import Spinner from "../../elements/Spinner";
import { t } from "../../i18n/language";
import { hasUnseenAnswer, resolveAll, standingOf, type Thread } from "../../state/feedback";
import { showError } from "../../state/notices";
import { anchorOf, cardsOf, groupsOf, threadsOf } from "./cards";
import { beyondOf, type View } from "./edges";
import { nameOf } from "./place";
import ThreadChat from "./ThreadChat";

function Row(props: { thread: Thread }) {
  return (
    <span class="flex min-w-0 flex-1 items-center gap-2 py-2">
      <Show when={props.thread.path !== undefined}>
        <span class="shrink-0 font-semibold">{nameOf(props.thread.lines)}</span>
      </Show>
      <span class="min-w-0 flex-1 truncate font-normal text-ink-muted">
        {props.thread.exchanges[0]?.comment}
      </span>
      <Switch>
        <Match when={standingOf(props.thread) === "working"}>
          <span class="shrink-0 font-normal">
            <Spinner label={t("lane.working")} />
          </span>
        </Match>
        <Match when={standingOf(props.thread) === "waiting"}>
          <span class="shrink-0 font-normal text-ink-muted">{t("lane.waiting")}</span>
        </Match>
      </Switch>
      <Show when={hasUnseenAnswer(props.thread)}>
        <span class="flex shrink-0 items-center gap-1 font-semibold text-spot">
          <Dot />
          {t("lane.newAnswer")}
        </span>
      </Show>
    </span>
  );
}

function questionOf(count: number) {
  return {
    title: t("lane.askTitle", count),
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

function Edge(props: {
  side: keyof typeof EDGE_PLACES;
  ref: (element: HTMLDivElement) => void;
  count: number;
  unseen: boolean;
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
          <IconButton
            raised
            label={props.label}
            code={String(props.count)}
            unseen={props.unseen}
            onClick={props.onClick}
          >
            {props.children}
          </IconButton>
        </div>
      </Show>
    </div>
  );
}

/**
 * Shows `threads`, the threads on the file at `path`, or the questions on no file where `path` is
 * undefined, each as a card beside the element that `elementOf` gives for it, 0 being the file's
 * header, whose top lies `topOf(element)` pixels below the lane's top. The thread `open` is open and
 * the others folded to their rows, or all folded where `open` is undefined; `form.view`, where `form`
 * is given, is a card of its own beside `form.element`, before that element's threads. A press on a
 * folded row, or on an edge's arrow for the nearest thread that way, calls `onOpen` with its thread's
 * id, and a press on the open row calls it with undefined. The header's plus calls `onPick`, and its
 * Clear comments takes every thread of the lane off the page once the user agrees.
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
  const beyond = createMemo(() => beyondOf(groups(), view(), hasUnseenAnswer));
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
    if (!(await asker(questionOf(ids.length)))) return;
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
        unseen={beyond().above.unseen}
        label={t("lane.above", beyond().above.count, beyond().above.unseen)}
        onClick={() => reach(beyond().above.nearest)}
      >
        <ArrowUp />
      </Edge>
      <Confirm asker={asker} />
      <Show when={cards().length > 0}>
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
        unseen={beyond().below.unseen}
        label={t("lane.below", beyond().below.count, beyond().below.unseen)}
        onClick={() => reach(beyond().below.nearest)}
      >
        <ArrowDown />
      </Edge>
    </aside>
  );
}
