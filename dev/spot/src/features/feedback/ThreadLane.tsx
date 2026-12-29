import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import Button from "../../elements/Button";
import Confirm, { createAsker } from "../../elements/lane/Confirm";
import Dot from "../../elements/Dot";
import { Fold, Folds } from "../../elements/lane/Folds";
import IconButton from "../../elements/IconButton";
import { ArrowDown, ArrowUp, Plus } from "../../elements/Icons";
import Lane from "../../elements/lane/Lane";
import { laidAt, shiftToShow } from "../../elements/stack";
import PaneHeader from "../../elements/panes/PaneHeader";
import { showError } from "../../elements/notices/notices";
import { useWords, type Words } from "../../i18n/words";
import type { LineRange, Thread } from "../../../../../plugins/spot/contract/thread";
import { anchorOf, cardsOf, groupsOf, threadsIn } from "./cards";
import { beyondOf, type Visible } from "./edges";
import { bringReachedCardIntoView, REACHED_CARD_ROOM } from "./pageMoves";
import { namePartsOf } from "./place";
import { type Feedback, hasUnseenMessage, stateOfThread } from "./feedback";
import StateLabel from "./StateLabel";
import ThreadChat from "./ThreadChat";

function Name(props: { range: LineRange | undefined }) {
  const t = useWords();
  const parts = () => namePartsOf(t, props.range);
  return (
    <span class="flex min-w-0 font-semibold">
      <span class="max-w-full shrink-0 overflow-hidden text-ellipsis whitespace-pre">
        {parts().head}
      </span>
      <Show when={parts().path !== ""}>
        <span dir="rtl" class="min-w-0 truncate">
          <bdi dir="ltr">{parts().path}</bdi>
        </span>
      </Show>
    </span>
  );
}

function Row(props: { thread: Thread; isSeen: Feedback["isSeen"] }) {
  const t = useWords();
  return (
    <span class="flex min-w-0 flex-1 items-center gap-2 py-2">
      <Show when={props.thread.path !== undefined}>
        <Name range={props.thread.lines} />
      </Show>
      <span class="min-w-0 flex-1 truncate font-normal text-ink-muted">
        {props.thread.exchanges[0]?.comment}
      </span>
      <Show when={hasUnseenMessage(props.thread, props.isSeen)}>
        <span class="flex shrink-0 items-center gap-1 font-semibold text-spot">
          <Dot />
          {t("lane.newAnswer")}
        </span>
      </Show>
      <span class="shrink-0 font-normal">
        <StateLabel state={stateOfThread(props.thread)} />
      </span>
    </span>
  );
}

function questionOf(t: Words, count: number) {
  return {
    title: t("lane.askTitle", count),
    agree: t("lane.clear"),
  };
}

const SIDE_ROOM = "pr-8 pl-3";

const ARROW_ROOM_PX = 40;

function clearOfArrows(shown: Visible, others: { topPx: number; threads: Thread[] }[]): Visible {
  const { above, below } = beyondOf(others, shown, () => false);
  return {
    topPx: shown.topPx + (above.count > 0 ? ARROW_ROOM_PX : 0),
    bottomPx: shown.bottomPx - (below.count > 0 ? ARROW_ROOM_PX : 0),
  };
}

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
    <div ref={props.ref} class={["sticky z-10 h-0", EDGE_PLACES[props.side].edge, SIDE_ROOM]}>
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

export default function ThreadLane(props: {
  path: string | undefined;
  onPick: () => void;
  threads: Thread[];
  elementOf: (thread: Thread) => number;
  topPxOf: (element: number) => number;
  open: string | undefined;
  onOpen: (id: string | undefined) => void;
  form: { element: number; view: JSX.Element } | undefined;
  feedback: Feedback;
}) {
  const t = useWords();
  const groups = createMemo((was: ReturnType<typeof groupsOf> | undefined) =>
    groupsOf(props.threads, props.elementOf, props.topPxOf, props.open, was),
  );
  const cards = createMemo(() => {
    const form = props.form;
    return cardsOf(
      groups(),
      form === undefined
        ? undefined
        : { element: form.element, topPx: props.topPxOf(form.element) },
    );
  });
  let aside: HTMLElement | undefined;
  let topEdge: HTMLDivElement | undefined;
  let bottomEdge: HTMLDivElement | undefined;
  const [visible, setVisible] = createSignal<Visible>({ topPx: 0, bottomPx: 0 });
  const measure = (): Visible | undefined => {
    if (aside === undefined || topEdge === undefined || bottomEdge === undefined) return;
    const from = aside.getBoundingClientRect().top;
    const now = {
      topPx: topEdge.getBoundingClientRect().top - from,
      bottomPx: bottomEdge.getBoundingClientRect().bottom - from,
    };
    setVisible(now);
    return now;
  };
  onSettled(() => {
    measure();
    document.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    return () => {
      document.removeEventListener("scroll", measure, { capture: true });
      window.removeEventListener("resize", measure);
    };
  });
  const boxes = new Map<string, HTMLElement>();
  const anchor = createMemo(() => anchorOf(groups(), props.open, props.form !== undefined));
  const opening = createMemo(() => props.form?.view ?? props.open);
  const [shifted, setShifted] = createSignal<{ of: unknown; shiftPx: number } | undefined>(
    undefined,
  );
  const laid = createMemo(() => {
    const [now, key] = [shifted(), anchor()];
    if (now === undefined || now.of !== opening() || key === undefined) return undefined;
    return { key, shiftPx: now.shiftPx };
  });
  let isDrawn = false;
  let reached: string | undefined;
  const openCard = () => {
    const card = cards().find((each) => each.key === anchor());
    const shown = measure();
    const opened = card && boxes.get(card.key)?.firstElementChild;
    if (card === undefined || shown === undefined || !(opened instanceof HTMLElement)) return;
    const room = clearOfArrows(
      shown,
      groups().filter((group) => group.key !== card.key),
    );
    return { topPx: card.topPx, heightPx: opened.offsetHeight, shown, room };
  };
  const lay = (of: unknown) => {
    const card = openCard();
    if (card === undefined) return;
    setShifted({ of, shiftPx: shiftToShow(card.topPx, card.heightPx, card.room) });
  };
  const raiseAsGrown = (key: string, byPx: number) => {
    const card = key === anchor() ? openCard() : undefined;
    if (card === undefined) return;
    const wasPx = laid()?.shiftPx ?? 0;
    const topPx = card.topPx + wasPx;
    const wasInView = topPx + card.heightPx - byPx <= card.shown.bottomPx;
    const lackPx = shiftToShow(topPx, card.heightPx, card.room);
    if (wasInView && lackPx < 0) setShifted({ of: opening(), shiftPx: wasPx + lackPx });
  };
  createEffect(opening, (now) => {
    const [wasDrawn, byArrow] = [isDrawn, now === reached];
    isDrawn = true;
    reached = undefined;
    setShifted(undefined);
    if (now === undefined) return;
    if (typeof now === "string" && (!wasDrawn || byArrow)) return;
    onSettled(() => lay(now));
  });
  const beyond = createMemo(() =>
    beyondOf(laidAt(groups(), laid()), visible(), (thread: Thread) =>
      hasUnseenMessage(thread, props.feedback.isSeen),
    ),
  );
  const reach = (group: { key: string; threads: Thread[] } | undefined) => {
    const id = group?.threads[0]?.id;
    if (group === undefined || id === undefined) return;
    if (id !== props.open) reached = id;
    props.onOpen(id);
    bringReachedCardIntoView(() => boxes.get(group.key));
  };
  const asker = createAsker();
  const clear = async () => {
    const ids = props.threads.map((thread) => thread.id);
    if (!(await asker(questionOf(t, ids.length)))) return;
    await props.feedback.resolve(ids).catch(showError);
  };
  return (
    <aside
      ref={aside}
      class="flex h-full flex-col font-sans text-body"
      aria-label={t("lane.threads")}
    >
      <PaneHeader overlay={cards().length > 0} class={["gap-2 bg-canvas", SIDE_ROOM]}>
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
        <div class={SIDE_ROOM}>
          <Folds open={props.open} onOpen={(id) => props.onOpen(id)}>
            <Lane cards={cards()} anchor={anchor()} laid={laid()} onGrown={raiseAsGrown}>
              {(card) => (
                <Show
                  when={card().kind === "threads"}
                  fallback={
                    <div ref={(element) => boxes.set(card().key, element)}>{props.form?.view}</div>
                  }
                >
                  <div
                    ref={(element) => boxes.set(card().key, element)}
                    class={["flex flex-col gap-1", REACHED_CARD_ROOM]}
                  >
                    <For each={threadsIn(card())} keyed={(thread) => thread.id}>
                      {(thread) => (
                        <Fold
                          value={thread().id}
                          title={<Row thread={thread()} isSeen={props.feedback.isSeen} />}
                          foldLabel={t("lane.fold")}
                          onOpen={(id) => props.onOpen(id)}
                        >
                          <ThreadChat
                            thread={thread()}
                            open={thread().id === props.open}
                            feedback={props.feedback}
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
