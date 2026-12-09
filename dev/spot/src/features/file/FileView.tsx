// How the page shows a file beside the lane of its threads: the file the user picked, shown again
// on each change to it, where they pick lines or the whole file and comment there, a Markdown file
// shown rendered, its blocks, its code's lines and its tables' cells picked in place of lines,
// until the user switches it to its source lines; and the lane at the right of the file, at the
// width the user picked, which holds each thread on the file, and the comment being written, beside
// its element; the card open and the switch kept with where the user stands in the work; the x at
// the right of the file's header closes the file, as an editor's tab does. In PR mode, the file
// shows as its pull request's diff, shown again on each change, a Markdown file rendered with the
// blocks that the diff adds and removes marked until the user switches it to its unified diff,
// where the user picks elements or lines of either side or the whole file, beside the lane of the
// threads on the diff. Before a file is
// picked, or once it's closed, the page lays out the same, saying what to do where the file goes,
// and the lane holds the questions asked on no file, the plus at its top asking Claude Code a new
// one.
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
import { CARD_GAP } from "../../elements/stack";
import PaneHeader from "../../elements/PaneHeader";
import { Pane, PaneBorder, Panes } from "../../elements/Panes";
import Segments from "../../elements/Segments";
import { t } from "../../i18n/language";
import { threadsOn, type LineRange, type Thread } from "../../state/feedback";
import { changesOf, linesOf } from "../../state/files";
import { keepWidth, widthOf } from "../../state/preferences";
import { diffOf, pullRequest } from "../../state/pullRequest";
import { keepView, keptView, type Open } from "../../state/view";
import DiffLines from "../diff/DiffLines";
import DiffMarkdown from "../diff/DiffMarkdown";
import {
  type DiffElement,
  elementOnDiff,
  markedOnDiff,
  renderedDiffOf,
  sidesOfDiff,
} from "../diff/renderedDiff";
import { rowOf, rowsOf, type Row } from "../diff/rows";
import CommentForm from "../feedback/CommentForm";
import ThreadLane from "../feedback/ThreadLane";
import { elementOf, elementsOf, markedOf } from "./element";
import FileLines from "./FileLines";
import FileMarkdown from "./FileMarkdown";

// The names of a Markdown file, as GitHub renders one: its extension, case aside.
const MARKDOWN = /\.(?:md|markdown)$/i;

// The two views of a Markdown file, as the switch in the file's header names them, in the language
// in use.
function views() {
  return [
    { value: "source", name: t("file.source") },
    { value: "rendered", name: t("file.rendered") },
  ] as const;
}

// Whether the file at `path` shows rendered: a Markdown file, unless the user turned the switch to
// Source.
function isRenderedAt(path: string): boolean {
  return MARKDOWN.test(path) && keptView().rendered !== false;
}

// The switch between a Markdown file's source and its rendered view, in the file's header, kept with
// where the user stands in the work, or nothing for a file of another kind.
function ViewSwitch(props: { path: string }) {
  return (
    <Show when={MARKDOWN.test(props.path)}>
      <Segments
        label={t("file.view")}
        options={views()}
        value={isRenderedAt(props.path) ? "rendered" : "source"}
        onChoose={(view) => keepView({ rendered: view === "rendered" })}
      />
    </Show>
  );
}

// The file at the left and the lane at the right, at the width the user picked, with the border
// between them that the user drags, scrolling as one, so each card stays beside its element. A
// rendered file lies on the chrome's gray, as FileMarkdown sets it on a sheet of its own.
function FileAndLane(props: { file: JSX.Element; lane: JSX.Element; rendered?: boolean }) {
  return (
    <Panes
      together
      widths={{ lane: widthOf("lane") }}
      onWidth={(_, width) => keepWidth("lane", width)}
    >
      <Pane min="20rem" class={props.rendered === true ? "bg-canvas" : undefined}>
        {props.file}
      </Pane>
      <PaneBorder label={t("file.resizeThreads")} />
      {/* At the width the user picked, where the page already has it as the lane opens. */}
      <Pane
        id="lane"
        size={widthOf("lane") === undefined ? 35 : (`${widthOf("lane") ?? 0}px` as const)}
        min="18rem"
        class="bg-canvas"
      >
        {props.lane}
      </Pane>
    </Panes>
  );
}

/**
 * Gives the card open in the lane of the file at `path()`, of its pull request's diff where
 * `onDiff()` is true, or of the questions on no file where it gives undefined, as `kept` gives it,
 * with the threads `threads` of that lane: `open`, the card; `openThread`, the open thread, while
 * it's still on the page; `onOpen`, which opens the thread of an id, or folds them all where it's
 * undefined; `openForm`, which opens the comment form on `range`, or on the whole file or no file
 * where it's undefined; and `form`, the form's card, beside the element that `elementOn` gives for
 * its range, made again only as what it's on or the view changes, so a draft in it stays as threads
 * change. Once sent, the form gives its place to its thread.
 */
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
  const form = createMemo(() => {
    const now = open();
    if (now?.kind !== "form") return undefined;
    return {
      element: elementOn(now.range),
      view: (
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
      ),
    };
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

// The distance from the top of `sheet`, which lays out a file and its header, to its element
// `element`, laid out as `line`: for the file's own, 0, its header's height and the room between
// cards, as the header sticks at the top of the sheet as the file scrolls, and the lane's header
// beside it as tall, so the threads on the file start below both.
function topIn(sheet: HTMLElement, element: number, line: HTMLElement): number {
  if (element === 0) return line.offsetHeight + CARD_GAP;
  return line.getBoundingClientRect().top - sheet.getBoundingClientRect().top;
}

// Whether what is open, a form or a thread, is on the file as a whole, which marks the file's
// header: `open`, the card open, `thread`, the open thread, and `selected`, the lines it's on.
function isOnWhole(
  open: Open | undefined,
  thread: Thread | undefined,
  selected: LineRange | undefined,
): boolean {
  return (open?.kind === "form" || thread !== undefined) && selected === undefined;
}

// The file's header, its own element, 0, which its threads lie beside, as its lines carry theirs:
// its path, `children`, and the x that calls `onClose`, marked while what's open is on the whole
// file.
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

// The file at `path`, or its pull request's diff where `onDiff` is true, under its header, beside
// the lane of its threads, while `loading` says what comes until the body can show, the file lying
// on the chrome's gray where `rendered` is true, and `header` in its header beside its path:
// `body`, given the lines selected, tracked, and the function that opens the comment form on lines,
// shows the file; `elementOn` gives the element that what's on lines lies beside, `topOf` the
// distance from the top of `sheet`, which lays out the header and the body, to an element, and
// `selectedOf` the lines that the body marks while the card `open`, or the thread `thread`, is
// open. The card open in the lane is kept, so that the page of the server's next run opens it
// again.
function OpenSheet(props: {
  path: string;
  onDiff: boolean;
  onClose: () => void;
  loading: string;
  rendered?: boolean;
  header?: JSX.Element;
  body: (
    selected: Accessor<LineRange | undefined>,
    onPick: (range: LineRange) => void,
  ) => JSX.Element;
  elementOn: (range: LineRange | undefined) => number;
  topOf: (sheet: HTMLElement, element: number) => number;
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
  // The file as laid out, which the lane measures its elements' tops in, and a count of each change
  // to its size, as a drag of a border or an edit moves the lines.
  let sheet: HTMLDivElement | undefined;
  const { observe, resized } = useResized();
  const topOf = (element: number): number => {
    resized();
    return sheet === undefined ? 0 : props.topOf(sheet, element);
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
                topOf={topOf}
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

function OpenFile(props: { path: string; onClose: () => void }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => {
    changesOf(props.path);
    return linesOf(props.path);
  });
  const isRendered = () => isRenderedAt(props.path);
  // The lines that each element of the rendered file comes from, in their order, while it shows so.
  const elements = createMemo(() => (isRendered() ? elementsOf(lines().join("\n")) : undefined));
  const elementOn = (range: LineRange | undefined) => elementOf(range, lines().length, elements());
  return (
    <OpenSheet
      path={props.path}
      onDiff={false}
      onClose={() => props.onClose()}
      loading={t("file.loading")}
      rendered={isRendered()}
      header={<ViewSwitch path={props.path} />}
      body={(selected, onPick) => (
        <Show
          when={isRendered()}
          fallback={
            <FileLines path={props.path} lines={lines()} selected={selected()} onPick={onPick} />
          }
        >
          <FileMarkdown
            path={props.path}
            text={lines().join("\n")}
            selected={selected()}
            onPick={onPick}
          />
        </Show>
      )}
      elementOn={elementOn}
      topOf={(sheet, element) => {
        lines();
        const line = sheet.querySelector<HTMLElement>(`[data-line="${element}"]`);
        return line === null ? 0 : topIn(sheet, element, line);
      }}
      // The lines that the open form or the open thread is on, up to its element.
      selectedOf={(open, thread) =>
        open?.kind === "form" ? open.range : markedOf(thread?.lines, elementOn(thread?.lines))
      }
    />
  );
}

// The element of the rendered diff `element`, as `elements` lists them, as `sheet` lays it out: the
// frame that carries its line, inside a removed run where it's on the old side, and outside one
// where it's on the new, or undefined where the page shows none.
function shownIn(sheet: HTMLElement, element: DiffElement | undefined): HTMLElement | undefined {
  if (element === undefined) return undefined;
  const frames = sheet.querySelectorAll<HTMLElement>(`[data-line="${element.at}"]`);
  return [...frames].find(
    (frame) => (frame.closest('[data-side="old"]') !== null) === (element.side === "old"),
  );
}

// The diff of the file at `path` beside the lane of its threads on the diff, read again on each
// change to the file, and on a new base of the pull request: a Markdown file rendered, with the
// blocks that the diff adds and removes marked, unless the user turned the switch to Source, or
// where the diff gives neither side of the file whole, and any other file as its unified diff.
function OpenDiff(props: { path: string; onClose: () => void }) {
  const base = createMemo(async () => (await pullRequest()).base);
  const diff = createMemo(() => {
    changesOf(props.path);
    return diffOf(base(), props.path);
  });
  // The sides of the file, while it shows rendered.
  const sides = createMemo(() => (isRenderedAt(props.path) ? sidesOfDiff(diff()) : undefined));
  // The rendered diff, while it shows so, and its elements down the page.
  const rendered = createMemo(() => {
    const both = sides();
    return both === undefined ? undefined : renderedDiffOf(diff().diff, both);
  });
  const elements = () => rendered()?.elements;
  // The rows of the diff, each unchanged line that it leaves out among them where it can expand.
  const rows = createMemo(() => rowsOf(diff().diff, diff().sides?.new));
  // The element of each row, as the diff last showed, and a count of each time it showed.
  let rowAt = (_row: Row): HTMLElement | undefined => undefined;
  const [shown, setShown] = createSignal(0);
  // The frame of the element `element`, as the sheet `sheet` lays out the diff.
  const frameOf = (sheet: HTMLElement, element: number): HTMLElement | undefined => {
    const laid = elements();
    if (laid !== undefined) return shownIn(sheet, laid[element - 1]);
    shown();
    const row = rows()[element - 1];
    return row === undefined ? undefined : rowAt(row);
  };
  return (
    <OpenSheet
      path={props.path}
      onDiff
      onClose={() => props.onClose()}
      loading={t("diff.loading")}
      rendered={rendered() !== undefined}
      header={<ViewSwitch path={props.path} />}
      body={(selected, onPick) => (
        <Show
          when={rendered()}
          fallback={
            <DiffLines
              path={props.path}
              diff={diff()}
              selected={selected()}
              onPick={onPick}
              onRows={(find) => {
                rowAt = find;
                setShown((count) => count + 1);
              }}
            />
          }
        >
          {(shownDiff) => (
            <DiffMarkdown
              path={props.path}
              text={sides()?.new ?? ""}
              shown={shownDiff()}
              selected={selected()}
              onPick={onPick}
            />
          )}
        </Show>
      )}
      elementOn={(range) => {
        const laid = elements();
        return laid === undefined ? rowOf(rows(), range) : elementOnDiff(laid, range);
      }}
      topOf={(sheet, element) => {
        const line = frameOf(sheet, element);
        if (line !== undefined) return topIn(sheet, element, line);
        // The file's header, for its own threads, and for each line the diff folds until it expands.
        const header = sheet.querySelector<HTMLElement>('[data-line="0"]');
        return header === null ? 0 : topIn(sheet, 0, header);
      }}
      selectedOf={(open, thread) => {
        if (open?.kind === "form") return open.range;
        const laid = elements();
        return laid === undefined ? thread?.lines : markedOnDiff(laid, thread?.lines);
      }}
    />
  );
}

// The layout with no file open: what to do in place of the file, and the lane of the questions on
// no file, all beside the file pane's header, as a file's own threads lie beside its header.
function NoFile(props: { onDiff: boolean }) {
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
      file={
        <>
          <PaneHeader ref={(element) => observer.observe(element)} />
          <Hint>{props.onDiff ? t("diff.pick") : t("file.pick")}</Hint>
        </>
      }
      lane={
        <ThreadLane
          path={undefined}
          onPick={() => openForm()}
          threads={threads()}
          elementOf={() => 0}
          topOf={() => header() + CARD_GAP}
          open={openThread()?.id}
          onOpen={onOpen}
          form={form()}
        />
      }
    />
  );
}

/**
 * Shows the file at `path`, from the repository's top, beside the lane of its threads, as this
 * module says, or, where `onDiff` is true, its pull request's diff beside the lane of the threads
 * on the diff, its header's x calling `onClose`; or, where `path` is undefined, the same layout
 * with what to do in place of the file, beside the lane of the questions on no file. Each other
 * file, and each switch between the file and its diff, starts afresh, with no draft of a comment.
 */
export default function FileView(props: {
  path: string | undefined;
  onDiff: boolean;
  onClose: () => void;
}) {
  return (
    <Show when={props.path} keyed fallback={<NoFile onDiff={props.onDiff} />}>
      {(path) => (
        <Show
          when={props.onDiff}
          fallback={<OpenFile path={path} onClose={() => props.onClose()} />}
        >
          <OpenDiff path={path} onClose={() => props.onClose()} />
        </Show>
      )}
    </Show>
  );
}
