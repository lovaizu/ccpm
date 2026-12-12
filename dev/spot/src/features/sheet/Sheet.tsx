// The sheet that a file or its diff opens on: its header, with what both show there, and the lane
// of its threads beside it, which the page shows too before a file is picked.
import type { JSX } from "@solidjs/web";
import {
  createMemo,
  createSignal,
  Errored,
  Loading,
  onSettled,
  Show,
  type Accessor,
} from "solid-js";
import Failure from "../../elements/Failure";
import Hint from "../../elements/Hint";
import IconButton from "../../elements/IconButton";
import { Cross } from "../../elements/Icons";
import { CARD_GAP_PX } from "../../elements/stack";
import PaneHeader from "../../elements/PaneHeader";
import { Pane, PaneBorder, Panes } from "../../elements/Panes";
import Segments from "../../elements/Segments";
import Toggle from "../../elements/Toggle";
import { t } from "../../i18n/language";
import { copySelected } from "../../state/copied";
import { threadsOn, type LineRange, type Thread } from "../../state/feedback";
import { keepWidthPx, widthPxOf } from "../../state/preferences";
import { keepView, keptView, type Open } from "../../state/view";
import CommentForm from "../feedback/CommentForm";
import ThreadLane from "../feedback/ThreadLane";
import { framesIn, linesSelected, selectedOf } from "./textPick";

function views() {
  return [
    { value: "source", name: t("file.source") },
    { value: "rendered", name: t("file.rendered") },
  ] as const;
}

// A file and its diff start as written, so that none of the prose goes to Haiku until the developer
// asks.
export function TranslateToggle(props: {
  when: boolean;
  pressed: boolean;
  onPressed: (on: boolean) => void;
}) {
  return (
    <Show when={props.when}>
      <Toggle pressed={props.pressed} onPressed={props.onPressed}>
        {t("file.translate")}
      </Toggle>
    </Show>
  );
}

export function ViewSwitch(props: { when: boolean; rendered: boolean; onChoose?: () => void }) {
  return (
    <Show when={props.when}>
      <Segments
        label={t("file.view")}
        options={views()}
        value={props.rendered ? "rendered" : "source"}
        onChoose={(view) => {
          props.onChoose?.();
          keepView({ rendered: view === "rendered" });
        }}
      />
    </Show>
  );
}

// The file and the lane scroll as one, so that each card stays beside its element. A rendered file
// lies on the chrome's gray, as MarkdownSheet sets it on a sheet of its own.
function FileAndLane(props: { file: JSX.Element; lane: JSX.Element; rendered?: boolean }) {
  return (
    <Panes
      together
      widthsPx={{ lane: widthPxOf("lane") }}
      onWidthPx={(_, widthPx) => keepWidthPx("lane", widthPx)}
    >
      <Pane min="20rem" class={props.rendered === true ? "bg-canvas" : undefined}>
        {props.file}
      </Pane>
      <PaneBorder label={t("file.resizeThreads")} />
      {/* At the width the user picked, where the page already has it as the lane opens. */}
      <Pane
        id="lane"
        size={widthPxOf("lane") === undefined ? 35 : (`${widthPxOf("lane") ?? 0}px` as const)}
        min="18rem"
        class="bg-canvas"
      >
        {props.lane}
      </Pane>
    </Panes>
  );
}

// The card open in the lane, as `kept` gives it.
function useCards(
  path: Accessor<string | undefined>,
  onDiff: Accessor<boolean>,
  threads: Accessor<Thread[]>,
  kept: Accessor<Open | undefined>,
  elementOn: (range: LineRange | undefined) => number,
) {
  // A memo, so that what reads it runs again only as the card changes, not as each answer is seen.
  const open = createMemo(kept);
  const setOpen = (card: Open | undefined) => keepView({ open: card });
  const [draft, setDraft] = createSignal("");
  const openThread = (): Thread | undefined => {
    const now = open();
    return now?.kind === "thread" ? threads().find((thread) => thread.id === now.id) : undefined;
  };
  const close = () => {
    setOpen(undefined);
    setDraft("");
  };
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
        draft={draft()}
        onDraft={setDraft}
        onSent={(id) => {
          setDraft("");
          setOpen({ kind: "thread", id });
        }}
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
      id === undefined ? close() : setOpen({ kind: "thread", id }),
    openForm: (range?: LineRange) => setOpen({ kind: "form", ...(range && { range }) }),
    form,
  };
}

// A count of each change to the size of the element that `observe` is given, as a drag of a border
// or an edit moves what it lays out, until the component that calls it goes.
function useResized(): { observe: (element: Element) => void; resized: Accessor<number> } {
  const [resized, setResized] = createSignal(0);
  const observer = new ResizeObserver(() => setResized((count) => count + 1));
  onSettled(() => () => observer.disconnect());
  return { observe: (element) => observer.observe(element), resized };
}

// For the file's own element, 0, its header's height and the room between cards, as the header
// sticks at the top of the sheet and the lane's header beside it is as tall, so that the threads on
// the file start below both.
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
  children?: JSX.Element;
}) {
  return (
    <PaneHeader class={["gap-3 pr-2 pl-4", props.marked ? "bg-mark" : "bg-sheet"]} data-line={0}>
      <h2 class="min-w-0 flex-1 truncate font-mono text-code">{props.path}</h2>
      {props.children}
      <IconButton label={t("file.close")} onClick={() => props.onClose()}>
        <Cross />
      </IconButton>
    </PaneHeader>
  );
}

// The card open in the lane is kept, so that the page of the server's next run opens it again.
export default function Sheet(props: {
  path: string;
  onDiff: boolean;
  onClose: () => void;
  loading: string;
  rendered?: boolean;
  fill?: boolean;
  header?: JSX.Element;
  body: (
    selected: Accessor<LineRange | undefined>,
    onPick: (range: LineRange) => void,
  ) => JSX.Element;
  elementOn: (range: LineRange | undefined) => number;
  topPxOf: (sheet: HTMLElement, element: number) => number;
  selectedOf: (open: Open | undefined, thread: Thread | undefined) => LineRange | undefined;
}) {
  const threads = () => threadsOn(props.path, props.onDiff);
  const { open, openThread, onOpen, openForm, form } = useCards(
    () => props.path,
    () => props.onDiff,
    threads,
    () => keptView().open,
    (range) => props.elementOn(range),
  );
  const selected = () => props.selectedOf(open(), openThread());
  let sheet: HTMLDivElement | undefined;
  const { observe, resized } = useResized();
  const topPxOf = (element: number): number => {
    resized();
    return sheet === undefined ? 0 : props.topPxOf(sheet, element);
  };
  const openOnSelection = (event: MouseEvent & { currentTarget: HTMLElement }) => {
    const selection = getSelection();
    const selected = selection === null ? undefined : selectedOf(selection);
    const range = selected && linesSelected(selected, framesIn(event.currentTarget, props.onDiff));
    if (range === undefined) return;
    void copySelected(range.text, { x: event.clientX, y: event.clientY });
    openForm(range);
  };
  return (
    <section class="h-full">
      <Errored fallback={(error) => <Failure error={error} />}>
        <FileAndLane
          rendered={props.rendered}
          file={
            <Loading fallback={<Hint>{props.loading}</Hint>}>
              <div
                ref={(element) => {
                  sheet = element;
                  observe(element);
                }}
                class={props.fill === true ? "flex h-full flex-col" : undefined}
                onClick={openOnSelection}
              >
                <FileHeader
                  path={props.path}
                  marked={isOnWhole(open(), openThread(), selected())}
                  onClose={() => props.onClose()}
                >
                  {props.header}
                </FileHeader>
                {props.body(selected, openForm)}
              </div>
            </Loading>
          }
          // The lane lays its threads out once the file's lines are there to lie beside.
          lane={
            <Loading>
              <ThreadLane
                path={props.path}
                onPick={() => openForm()}
                threads={threads()}
                elementOf={(thread) => props.elementOn(thread.lines)}
                topPxOf={topPxOf}
                open={openThread()?.id}
                onOpen={onOpen}
                form={form()}
              />
            </Loading>
          }
        />
      </Errored>
    </section>
  );
}

// A file's own threads lie beside its header, so the questions on no file lie beside the file pane's.
export function NoFile() {
  const threads = () => threadsOn(undefined, false);
  // The card open in the lane, as kept, while no file is kept as picked, as the card of a file kept
  // as picked is that file's, which the page opens next.
  const { openThread, onOpen, openForm, form } = useCards(
    () => undefined,
    () => false,
    threads,
    () => (keptView().picked === undefined ? keptView().open : undefined),
    () => 0,
  );
  // The height of the file pane's header, which the questions lie below, by the room between cards,
  // measured as the page lays it out, as it has none yet as the lane first lays out its cards.
  const [header, setHeader] = createSignal(0);
  const observer = new ResizeObserver(([entry]) =>
    setHeader(entry?.borderBoxSize[0]?.blockSize ?? 0),
  );
  onSettled(() => () => observer.disconnect());
  return (
    <FileAndLane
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
        />
      }
    />
  );
}
