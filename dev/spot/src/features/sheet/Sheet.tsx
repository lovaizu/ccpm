import type { JSX } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  Errored,
  Loading,
  onSettled,
  Show,
  untrack,
  type Accessor,
} from "solid-js";
import {
  MODEL_TRAITS,
  nextTranslationModel,
  type TranslationModel,
} from "../../../../../plugins/spot/contract/models";
import type { LineRange, Thread } from "../../../../../plugins/spot/contract/thread";
import type { Open } from "../../../../../plugins/spot/contract/view";
import BelowHeader from "../../elements/panes/BelowHeader";
import Failure from "../../elements/Failure";
import Hint from "../../elements/Hint";
import IconButton from "../../elements/IconButton";
import { Bot, Cross } from "../../elements/Icons";
import { CARD_GAP_PX } from "../../elements/stack";
import PaneHeader from "../../elements/panes/PaneHeader";
import { Pane, PaneBorder, Panes } from "../../elements/panes/Panes";
import Segments from "../../elements/Segments";
import Spinner from "../../elements/Spinner";
import Toggle from "../../elements/Toggle";
import { useWords, type Words } from "../../i18n/words";
import CommentForm from "../feedback/CommentForm";
import type { Feedback } from "../feedback/feedback";
import ThreadLane from "../feedback/ThreadLane";
import { FILE_HEADER, type Body, type Parts } from "./kind";
import { rangeNow } from "./linesSeen";
import type { OpenFile } from "./open";
import { type DrawnFile, useReadingPlace } from "./readingPlace";
import { framesIn, linesSelected, selectedOf } from "./textPick";

function views(t: Words) {
  return [
    { value: "source", name: t("file.source") },
    { value: "rendered", name: t("file.rendered") },
  ] as const;
}

function TranslateToggle(props: { when: boolean; isTranslating: boolean; file: OpenFile }) {
  const t = useWords();
  const nameOf = (name: TranslationModel) => MODEL_TRAITS[name].name;
  return (
    <Show when={props.when}>
      <div class="flex items-center gap-0.5">
        <Toggle pressed={props.file.translated()} onPressed={(on) => props.file.onTranslated(on)}>
          <Show when={props.isTranslating} fallback={t("file.translate")}>
            <Spinner label={t("file.translate")} inheritsColor />
          </Show>
        </Toggle>
        <IconButton
          label={t(
            "file.translationModel",
            nameOf(props.file.model()),
            nameOf(nextTranslationModel(props.file.model())),
          )}
          code={nameOf(props.file.model())}
          onClick={() => void props.file.onModel()}
        >
          <Bot />
        </IconButton>
      </div>
    </Show>
  );
}

function ViewSwitch(props: { when: boolean; file: OpenFile }) {
  const t = useWords();
  return (
    <Show when={props.when}>
      <Segments
        label={t("file.view")}
        options={views(t)}
        value={props.file.rendered() ? "rendered" : "source"}
        onChoose={(view) => props.file.onRendered(view === "rendered")}
      />
    </Show>
  );
}

function FileAndLane(props: {
  file: JSX.Element;
  lane: JSX.Element;
  rendered?: boolean;
  of: Pick<OpenFile, "lane" | "filesHidden">;
}) {
  const t = useWords();
  return (
    <Panes
      scrollsTogether
      hiddenBeside={props.of.filesHidden()}
      widthsPx={{ lane: props.of.lane.widthPx() }}
      onWidthPx={(_, widthPx) => props.of.lane.onWidthPx(widthPx)}
    >
      <Pane min="20rem" class={props.rendered === true ? "bg-canvas" : undefined}>
        {props.file}
      </Pane>
      <PaneBorder label={t("file.resizeThreads")} />
      <Pane
        id="lane"
        size={
          props.of.lane.widthPx() === undefined
            ? 35
            : (`${props.of.lane.widthPx() ?? 0}px` as const)
        }
        min="18rem"
        class="bg-canvas"
      >
        {props.lane}
      </Pane>
    </Panes>
  );
}

function useCards(
  path: Accessor<string | undefined>,
  onDiff: Accessor<boolean>,
  threads: Accessor<Thread[]>,
  of: Pick<OpenFile, "card" | "onCard">,
  feedback: Feedback,
  elementOn: (range: LineRange | undefined) => number,
) {
  const open = createMemo(() => of.card());
  const openThread = (): Thread | undefined => {
    const now = open();
    return now?.kind === "thread" ? threads().find((thread) => thread.id === now.id) : undefined;
  };
  const close = () => of.onCard(undefined);
  const formView = createMemo(() => {
    const now = open();
    if (now?.kind !== "form") return undefined;
    return (
      <CommentForm
        path={path()}
        range={now.range}
        onDiff={onDiff()}
        feedback={feedback}
        onSent={(id) => of.onCard({ kind: "thread", id })}
        onCancel={close}
      />
    );
  });
  const form = createMemo(() => {
    const now = open();
    if (now?.kind !== "form") return undefined;
    return { element: elementOn(now.range), view: formView() };
  });
  return {
    open,
    openThread,
    onOpen: (id: string | undefined) =>
      id === undefined ? close() : of.onCard({ kind: "thread", id }),
    openForm: (range?: LineRange) => of.onCard({ kind: "form", ...(range && { range }) }),
    form,
  };
}

function useResized(): { observe: (element: Element) => void; resized: Accessor<number> } {
  const [resized, setResized] = createSignal(0);
  const observer = new ResizeObserver(() => setResized((count) => count + 1));
  onSettled(() => () => observer.disconnect());
  return { observe: (element) => observer.observe(element), resized };
}

export function useKindSheet<P extends Parts>(
  file: OpenFile,
  partsOf: () => P,
  ownHeader?: (parts: P) => JSX.Element,
) {
  const parts = createMemo(() => untrack(partsOf));
  const look = () => parts().look?.() ?? "written";
  const header = () => (
    <>
      <TranslateToggle
        when={parts().translates?.() === true}
        isTranslating={parts().isTranslating?.() === true}
        file={file}
      />
      {ownHeader?.(parts())}
      <ViewSwitch when={parts().renders?.() === true} file={file} />
    </>
  );
  return {
    parts,
    sheet: {
      get rendered() {
        return look() !== "written";
      },
      get fill() {
        return look() === "filled";
      },
      get header() {
        return header();
      },
    },
  };
}

export function kindBody(parts: Accessor<Parts>, fallback: Body): Body {
  return (selected, onPick) => (
    <Show when={parts().body?.()} keyed fallback={fallback(selected, onPick)}>
      {(body) => body(selected, onPick)}
    </Show>
  );
}

export function topIn(sheet: HTMLElement, element: number, line: HTMLElement): number {
  if (element === FILE_HEADER) return line.offsetHeight + CARD_GAP_PX;
  return line.getBoundingClientRect().top - sheet.getBoundingClientRect().top;
}

function isOnWhole(
  open: Open | undefined,
  thread: Thread | undefined,
  selected: LineRange | undefined,
): boolean {
  return (open?.kind === "form" || thread !== undefined) && selected === undefined;
}

function FileHeader(props: {
  path: string;
  marked: boolean;
  onClose: () => void;
  filesHidden: boolean;
  children?: JSX.Element;
}) {
  const t = useWords();
  return (
    <PaneHeader
      class={[
        "gap-3 pr-2",
        props.filesHidden ? "pl-11" : "pl-4",
        props.marked ? "bg-mark" : "bg-sheet",
      ]}
      data-line={FILE_HEADER}
    >
      <h2 class="min-w-0 flex-1 truncate font-mono text-code">{props.path}</h2>
      {props.children}
      <IconButton label={t("file.close")} onClick={() => props.onClose()}>
        <Cross />
      </IconButton>
    </PaneHeader>
  );
}

export type Places = DrawnFile;

const UNREAD: Places = {
  lines: [],
  rendered: false,
  elementOn: () => FILE_HEADER,
  frameOf: () => undefined,
};

function createPlaces(
  places: () => Places,
  readingPlace: ReturnType<typeof useReadingPlace>,
): Accessor<Places | undefined> {
  const [held, setHeld] = createSignal<Places | undefined>(undefined);
  let drawn: Places | undefined;
  createEffect(
    () => {
      const next = places();
      untrack(() => drawn && readingPlace.beforeRedraw(drawn, next));
      return next;
    },
    {
      effect: (read) => {
        drawn = read;
        setHeld(() => read);
        queueMicrotask(() => readingPlace.putBack(read));
      },
      error: () => {
        drawn = undefined;
        setHeld(() => UNREAD);
      },
    },
  );
  return held;
}

export default function Sheet(props: {
  file: OpenFile;
  feedback: Feedback;
  onDiff: boolean;
  loading: string;
  fill?: boolean;
  header?: JSX.Element;
  body: Body;
  places: () => Places;
  topPxOf: (sheet: HTMLElement, element: number) => number;
  selectedOf: (
    open: Open | undefined,
    thread: Thread | undefined,
    elementOn: Places["elementOn"],
  ) => LineRange | undefined;
}) {
  const threads = () => props.feedback.on(props.file.path, props.onDiff);
  let sheet: HTMLDivElement | undefined;
  const readingPlace = useReadingPlace(
    () => sheet,
    untrack(() => (props.onDiff ? "new" : undefined)),
  );
  const places = createPlaces(() => props.places(), readingPlace);
  const now = (range: LineRange | undefined) => rangeNow(range, places()?.lines ?? []);
  const elementOn = (range: LineRange | undefined) =>
    places()?.elementOn(now(range)) ?? FILE_HEADER;
  const { open, openThread, onOpen, openForm, form } = useCards(
    () => props.file.path,
    () => props.onDiff,
    threads,
    untrack(() => props.file),
    untrack(() => props.feedback),
    elementOn,
  );
  const selected = createMemo(() => {
    const read = places();
    if (read === undefined) return undefined;
    const [card, thread] = [open(), openThread()];
    return props.selectedOf(
      card?.kind === "form" ? { ...card, range: now(card.range) } : card,
      thread && { ...thread, lines: now(thread.lines) },
      read.elementOn,
    );
  });
  const picked = createMemo(
    () => {
      const card = open();
      if (card?.kind === "form") return { card, range: card.range };
      const thread = openThread();
      return thread && { card: thread.id, range: thread.lines };
    },
    { equals: (one, other) => one?.card === other?.card },
  );
  createEffect(picked, (opened) => {
    const [read, range] = untrack(() => [places(), now(opened?.range)]);
    if (read !== undefined && range !== undefined) readingPlace.holdPicked(read, range);
  });
  const pick = (range: LineRange) => openForm(range);
  const { observe, resized } = useResized();
  createEffect(resized, () => {
    const read = untrack(places);
    if (read !== undefined) readingPlace.putBack(read);
  });
  const topPxOf = (element: number): number => {
    resized();
    places();
    return sheet === undefined ? 0 : props.topPxOf(sheet, element);
  };
  const openOnSelection = (event: MouseEvent & { currentTarget: HTMLElement }) => {
    const selection = getSelection();
    const selected = selection === null ? undefined : selectedOf(selection);
    const range = selected && linesSelected(selected, framesIn(event.currentTarget, props.onDiff));
    if (range === undefined) return;
    props.file.onCopy(range.text, { x: event.clientX, y: event.clientY });
    pick(range);
  };
  return (
    <section class="h-full">
      <FileAndLane
        of={props.file}
        rendered={places()?.rendered === true}
        file={
          <Errored
            fallback={(error) => (
              <BelowHeader>
                <Failure error={error} />
              </BelowHeader>
            )}
          >
            <Loading
              fallback={
                <BelowHeader>
                  <Hint>{props.loading}</Hint>
                </BelowHeader>
              }
            >
              <div
                ref={(element) => {
                  sheet = element;
                  observe(element);
                }}
                class={props.fill === true ? "flex h-full flex-col" : undefined}
                onClick={openOnSelection}
              >
                <FileHeader
                  path={props.file.path}
                  marked={isOnWhole(open(), openThread(), selected())}
                  filesHidden={props.file.filesHidden()}
                  onClose={() => props.file.onClose()}
                >
                  {props.header}
                </FileHeader>
                {props.body(selected, pick)}
              </div>
            </Loading>
          </Errored>
        }
        lane={
          <Show when={places() !== undefined}>
            <ThreadLane
              path={props.file.path}
              onPick={() => openForm()}
              threads={threads()}
              elementOf={(thread) => elementOn(thread.lines)}
              topPxOf={topPxOf}
              open={openThread()?.id}
              onOpen={onOpen}
              form={form()}
              feedback={props.feedback}
            />
          </Show>
        }
      />
    </section>
  );
}

export type NoFileProps = { feedback: Feedback } & Pick<
  OpenFile,
  "card" | "onCard" | "lane" | "filesHidden"
>;

export function NoFile(props: NoFileProps) {
  const threads = () => props.feedback.on(undefined, false);
  const { openThread, onOpen, openForm, form } = useCards(
    () => undefined,
    () => false,
    threads,
    untrack(() => ({ card: props.card, onCard: props.onCard })),
    untrack(() => props.feedback),
    () => FILE_HEADER,
  );
  const [header, setHeader] = createSignal(0);
  const observer = new ResizeObserver(([entry]) =>
    setHeader(entry?.borderBoxSize[0]?.blockSize ?? 0),
  );
  onSettled(() => () => observer.disconnect());
  return (
    <FileAndLane
      of={props}
      file={<PaneHeader ref={(element) => observer.observe(element)} />}
      lane={
        <ThreadLane
          path={undefined}
          onPick={() => openForm()}
          threads={threads()}
          elementOf={() => FILE_HEADER}
          topPxOf={() => header() + CARD_GAP_PX}
          open={openThread()?.id}
          onOpen={onOpen}
          form={form()}
          feedback={props.feedback}
        />
      }
    />
  );
}
