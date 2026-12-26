// How a pane shows a file or its diff with the lane of its threads beside it, and which of the
// pane's parts a file's kind gives in place of the pane's own.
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
import BelowHeader from "../../elements/BelowHeader";
import Failure from "../../elements/Failure";
import Hint from "../../elements/Hint";
import IconButton from "../../elements/IconButton";
import { Bot, Cross } from "../../elements/Icons";
import { CARD_GAP_PX } from "../../elements/stack";
import PaneHeader from "../../elements/PaneHeader";
import { Pane, PaneBorder, Panes } from "../../elements/Panes";
import Segments from "../../elements/Segments";
import Spinner from "../../elements/Spinner";
import Toggle from "../../elements/Toggle";
import { useWords, type Words } from "../../i18n/words";
import CommentForm from "../feedback/CommentForm";
import type { Feedback } from "../feedback/feedback";
import ThreadLane from "../feedback/ThreadLane";
import type { Body, Parts } from "./kind";
import { rangeNow } from "./linesSeen";
import type { OpenFile } from "./open";
import { framesIn, linesSelected, selectedOf } from "./textPick";

function views(t: Words) {
  return [
    { value: "source", name: t("file.source") },
    { value: "rendered", name: t("file.rendered") },
  ] as const;
}

// A file and its diff start as written, so that none of the prose goes to a model until the
// developer asks.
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

// The file and the lane scroll as one, so that each card stays beside its element. A rendered file
// lies on the chrome's gray, as MarkdownSheet sets it on a sheet of its own.
function FileAndLane(props: {
  file: JSX.Element;
  lane: JSX.Element;
  rendered?: boolean;
  of: Pick<OpenFile, "lane" | "filesHidden">;
}) {
  const t = useWords();
  return (
    <Panes
      together
      hiddenBeside={props.of.filesHidden()}
      widthsPx={{ lane: props.of.lane.widthPx() }}
      onWidthPx={(_, widthPx) => props.of.lane.onWidthPx(widthPx)}
    >
      <Pane min="20rem" class={props.rendered === true ? "bg-canvas" : undefined}>
        {props.file}
      </Pane>
      <PaneBorder label={t("file.resizeThreads")} />
      {/* At the width the user picked, where the page already has it as the lane opens. */}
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
  // A memo, so that what reads it runs again only as the card changes, not as each answer is seen.
  const open = createMemo(() => of.card());
  const openThread = (): Thread | undefined => {
    const now = open();
    return now?.kind === "thread" ? threads().find((thread) => thread.id === now.id) : undefined;
  };
  const close = () => of.onCard(undefined);
  // Made once for each form that opens, as a change of the file's lines moves only its place, so
  // that the caret and the text that an input method still converts stay.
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

// A drag of a border or an edit moves what the sheet lays out, so the lane measures each place again
// on each change of the sheet's size.
function useResized(): { observe: (element: Element) => void; resized: Accessor<number> } {
  const [resized, setResized] = createSignal(0);
  const observer = new ResizeObserver(() => setResized((count) => count + 1));
  onSettled(() => () => observer.disconnect());
  return { observe: (element) => observer.observe(element), resized };
}

// What a view shows around a file's kind, each part that the kind leaves out falling back to what
// the view shows for every file. The kind's parts are made anew for each file alone, as they keep
// their own state while the file is open.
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

// The file's header sticks at the top of the sheet, and the lane's header beside it is as tall, so
// the threads on the whole file start below both.
export function topIn(sheet: HTMLElement, element: number, line: HTMLElement): number {
  if (element === 0) return line.offsetHeight + CARD_GAP_PX;
  return line.getBoundingClientRect().top - sheet.getBoundingClientRect().top;
}

function isOnWhole(
  open: Open | undefined,
  thread: Thread | undefined,
  selected: LineRange | undefined,
): boolean {
  return (open?.kind === "form" || thread !== undefined) && selected === undefined;
}

// The file's header is its element 0, which the threads on the whole file lie beside.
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
        // Clear of the button that shows the file tree again, which lies here while it's hidden.
        props.filesHidden ? "pl-11" : "pl-4",
        props.marked ? "bg-mark" : "bg-sheet",
      ]}
      data-line={0}
    >
      <h2 class="min-w-0 flex-1 truncate font-mono text-code">{props.path}</h2>
      {props.children}
      <IconButton label={t("file.close")} onClick={() => props.onClose()}>
        <Cross />
      </IconButton>
    </PaneHeader>
  );
}

/** What the lane reads of the file. */
export type Places = {
  /** The file's own, whatever the view shows, a line that the page doesn't have being a hole. */
  lines: string[];
  rendered: boolean;
  elementOn: (range: LineRange | undefined) => number;
};

// Of a file that can't be read, every thread lies at the sheet's top.
const UNREAD: Places = { lines: [], rendered: false, elementOn: () => 0 };

// Copied by an effect that takes the failure, as a computation that read the file would fail with
// it, and with it the lane, which lies outside the file's boundary. Undefined until the file comes.
function createPlaces(places: () => Places): Accessor<Places | undefined> {
  const [held, setHeld] = createSignal<Places | undefined>(undefined);
  createEffect(places, {
    effect: (read) => {
      setHeld(() => read);
    },
    error: () => {
      setHeld(() => UNREAD);
    },
  });
  return held;
}

// The card open in the lane is kept, so that the page of the server's next run opens it again. The
// file fails apart from its threads.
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
  const places = createPlaces(() => props.places());
  const now = (range: LineRange | undefined) => rangeNow(range, places()?.lines ?? []);
  const elementOn = (range: LineRange | undefined) => places()?.elementOn(now(range)) ?? 0;
  const { open, openThread, onOpen, openForm, form } = useCards(
    () => props.file.path,
    () => props.onDiff,
    threads,
    untrack(() => props.file),
    untrack(() => props.feedback),
    elementOn,
  );
  // A memo, as each line of the file reads it, and each search for where the lines now lie reads the
  // whole file.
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
  const pick = (range: LineRange) => openForm(range);
  let sheet: HTMLDivElement | undefined;
  const { observe, resized } = useResized();
  const topPxOf = (element: number): number => {
    resized();
    // Read, so that the lane measures each place again once the file changes.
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
        // The lane lays its threads out once the file's lines are there to lie beside.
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

// A file's own threads lie beside its header, so the questions on no file lie beside the file pane's.
export function NoFile(props: NoFileProps) {
  const threads = () => props.feedback.on(undefined, false);
  const { openThread, onOpen, openForm, form } = useCards(
    () => undefined,
    () => false,
    threads,
    untrack(() => ({ card: props.card, onCard: props.onCard })),
    untrack(() => props.feedback),
    () => 0,
  );
  // Measured as the page lays the file pane's header out, as the header has no height yet when the
  // lane first lays out its cards.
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
          elementOf={() => 0}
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
