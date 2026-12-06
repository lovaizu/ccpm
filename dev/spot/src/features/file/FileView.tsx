// How the page shows a file beside the lane of its threads: the file the user picked, shown again
// on each change to it, where they pick lines or the whole file and comment there, a Markdown file
// shown rendered, its blocks, its code's lines and its tables' cells picked in place of lines, and
// an HTML file shown as it looks, its threads beside its header, a part of it picked with Point in
// the header, which a pick or Esc turns off, each until the user switches it to its source lines;
// and the lane at the right of the file, at the width the user picked, which holds each thread on
// the file, and the comment being written, beside its element; the card open and the
// switch kept with where the user stands in the work; the x at the right of the file's header
// closes the file, as an editor's tab does. Before a file is picked, or once it's closed, the page
// lays out the same, saying what to do where the file goes, and the lane holds the questions asked
// on no file, the plus at its top asking Claude Code a new one.
import type { JSX } from "@solidjs/web";
import { toast } from "@ui-sdk/solid/toast";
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
import Toggle from "../../elements/Toggle";
import { t } from "../../i18n/language";
import { threadsOn, type LineRange, type Thread } from "../../state/feedback";
import { changesOf, linesOf } from "../../state/files";
import { keepWidth, widthOf } from "../../state/preferences";
import { keepView, keptView, type Open } from "../../state/view";
import CommentForm from "../feedback/CommentForm";
import ThreadLane from "../feedback/ThreadLane";
import { elementOf, elementsOf, markedOf } from "./element";
import { partOf } from "./htmlLines";
import FileLines from "./FileLines";
import FileHtml from "./FileHtml";
import FileMarkdown from "./FileMarkdown";

// The names of a Markdown file, as GitHub renders one: its extension, case aside.
const MARKDOWN = /\.(?:md|markdown)$/i;
// The names of an HTML file, as a browser opens one from the disk: its extension, case aside.
const HTML = /\.html?$/i;

// The two views of a Markdown or an HTML file, as the switch in the file's header names them, in
// the language in use.
function views() {
  return [
    { value: "source", name: t("file.source") },
    { value: "rendered", name: t("file.rendered") },
  ] as const;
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
 * Gives the card open in the lane of the file at `path()`, or of the questions on no file where it
 * gives undefined, as `kept` gives it, with the threads `threads` of that lane: `open`, the card;
 * `openThread`, the open thread, while it's still on the page; `onOpen`, which opens the thread of
 * an id, or folds them all where it's undefined; `openForm`, which opens the comment form on `range`,
 * or on the whole file or no file where it's undefined; and `form`, the form's card, beside the
 * element that `elementOn` gives for its range, made again only as what it's on or the view changes,
 * so a draft in it stays as threads change. Once sent, the form gives its place to its thread.
 */
function useCards(
  path: Accessor<string | undefined>,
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

function OpenFile(props: { path: string; onClose: () => void }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => {
    changesOf(props.path);
    return linesOf(props.path);
  });
  const threads = () => threadsOn(props.path);
  // Whether the file can show rendered, and whether it does: a Markdown or an HTML file, unless
  // the user turned the switch to Source.
  const isHtml = () => HTML.test(props.path);
  const canRender = () => MARKDOWN.test(props.path) || isHtml();
  const isRendered = () => canRender() && keptView().rendered !== false;
  // Whether Point is on, so that a click on the HTML file picks a part of it.
  const [pointing, setPointing] = createSignal(false);
  // Esc turns Point off where focus lies on the page, as the picker in the frame does where it lies
  // there.
  const stopOnEsc = (event: KeyboardEvent) => {
    if (event.key === "Escape") setPointing(false);
  };
  onSettled(() => {
    document.addEventListener("keydown", stopOnEsc);
    return () => document.removeEventListener("keydown", stopOnEsc);
  });
  // The lines that each element of the rendered file comes from, in their order, while it shows so;
  // none for an HTML file, whose threads lie beside its header.
  const elements = createMemo(() => {
    if (!isRendered()) return undefined;
    return isHtml() ? [] : elementsOf(lines().join("\n"));
  });
  const elementOn = (range: LineRange | undefined) => elementOf(range, lines().length, elements());
  // The card open in the lane, as kept, so that the page of the server's next run opens it again.
  const { open, openThread, onOpen, openForm, form } = useCards(
    () => props.path,
    threads,
    () => keptView().open,
    elementOn,
  );
  // Opens the form on the lines of a part picked in the HTML file, by its marks in `shown`, the
  // source of the file that the frame shows, only where the file still holds that source, and tells
  // the user why where it opens none.
  const openFormOnPart = (marks: string[], shown: string) => {
    const part = partOf(lines(), shown, marks);
    if (part.kind === "lines") openForm(part.range);
    else if (part.kind === "changed") toast.info(t("file.pickedChanged"));
    else toast.info(t("file.pickedOutside"));
  };
  // The lines that the open form or the open thread is on, up to its element.
  const selected = (): LineRange | undefined => {
    const now = open();
    if (now?.kind === "form") return now.range;
    const thread = openThread();
    return markedOf(thread?.lines, elementOn(thread?.lines));
  };
  // The file's lines as laid out, which the lane measures its elements' tops in, and a count of
  // each change to their size, as a drag of a border or an edit moves the lines.
  let sheet: HTMLDivElement | undefined;
  const [resized, setResized] = createSignal(0);
  const observer = new ResizeObserver(() => setResized((count) => count + 1));
  onSettled(() => () => observer.disconnect());
  const topOf = (element: number): number => {
    resized();
    lines();
    if (sheet === undefined) return 0;
    const line = sheet.querySelector<HTMLElement>(`[data-line="${element}"]`);
    if (line === null) return 0;
    // The file's header sticks at the top of the sheet as the file scrolls, and the lane's header
    // beside it as tall, so the threads on the file start below both, by the room between cards.
    if (element === 0) return line.offsetHeight + CARD_GAP;
    return line.getBoundingClientRect().top - sheet.getBoundingClientRect().top;
  };
  // Whether what is open, a form or a thread, is on the file as a whole, which marks the file's
  // header.
  const isOnFile = () =>
    (open()?.kind === "form" || openThread() !== undefined) && selected() === undefined;
  return (
    <section class="h-full">
      <Errored fallback={(error) => <Failure error={error} />}>
        <FileAndLane
          rendered={isRendered()}
          file={
            <Loading fallback={<Hint>{t("file.loading")}</Hint>}>
              {/* An HTML file fills the height of the pane below the header. */}
              <div
                ref={(element) => {
                  sheet = element;
                  observer.observe(element);
                }}
                class={isRendered() && isHtml() ? "flex h-full flex-col" : undefined}
              >
                {/* The file's own element, 0, which its threads lie beside, as the lines carry
                    theirs. */}
                <PaneHeader
                  class={["gap-3 pr-2 pl-4", isOnFile() ? "bg-mark" : "bg-sheet"]}
                  data-line={0}
                >
                  <h2 class="min-w-0 flex-1 truncate font-mono text-code">{props.path}</h2>
                  <Show when={isRendered() && isHtml()}>
                    <Toggle pressed={pointing()} onPressed={setPointing} hint={t("file.pointDoes")}>
                      {t("file.point")}
                    </Toggle>
                  </Show>
                  <Show when={canRender()}>
                    <Segments
                      label={t("file.view")}
                      options={views()}
                      value={isRendered() ? "rendered" : "source"}
                      onChoose={(view) => {
                        setPointing(false);
                        keepView({ rendered: view === "rendered" });
                      }}
                    />
                  </Show>
                  <IconButton label={t("file.close")} onClick={() => props.onClose()}>
                    <Cross />
                  </IconButton>
                </PaneHeader>
                <Show
                  when={isRendered()}
                  fallback={
                    <FileLines
                      path={props.path}
                      lines={lines()}
                      selected={selected()}
                      onPick={openForm}
                    />
                  }
                >
                  <Show
                    when={isHtml()}
                    fallback={
                      <FileMarkdown
                        path={props.path}
                        text={lines().join("\n")}
                        selected={selected()}
                        onPick={openForm}
                      />
                    }
                  >
                    <FileHtml
                      path={props.path}
                      pointing={pointing()}
                      onPick={openFormOnPart}
                      onStop={() => setPointing(false)}
                    />
                  </Show>
                </Show>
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
                elementOf={(thread) => elementOn(thread.lines)}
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

// The layout with no file open: what to do in place of the file, and the lane of the questions on
// no file, all beside the file pane's header, as a file's own threads lie beside its header.
function NoFile() {
  const threads = () => threadsOn(undefined);
  // The card open in the lane, as kept, while no file is kept as picked, as the card of a file kept
  // as picked is that file's, which the page opens next.
  const { openThread, onOpen, openForm, form } = useCards(
    () => undefined,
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
          <Hint>{t("file.pick")}</Hint>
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
 * module says, its header's x calling `onClose`; or, where `path` is undefined, the same layout
 * with what to do in place of the file, beside the lane of the questions on no file. Each other
 * file starts afresh, with no draft of a comment.
 */
export default function FileView(props: { path: string | undefined; onClose: () => void }) {
  return (
    <Show when={props.path} keyed fallback={<NoFile />}>
      {(path) => <OpenFile path={path} onClose={() => props.onClose()} />}
    </Show>
  );
}
