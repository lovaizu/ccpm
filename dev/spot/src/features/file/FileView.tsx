// How the page shows a file, or in PR mode its pull request's diff, beside the lane of its threads,
// and what it shows in their place before a file is picked.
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
import { elementOf, elementsOf, markedOf, textElementsOf } from "./element";
import { partOf } from "./htmlLines";
import FileLines from "./FileLines";
import FileHtml from "./FileHtml";
import FileMarkdown from "./FileMarkdown";
import FileText from "./FileText";

// The names of a Markdown file, as GitHub renders one: its extension, case aside.
const MARKDOWN = /\.(?:md|markdown)$/i;
// The names of an HTML file, as a browser opens one from the disk: its extension, case aside.
const HTML = /\.html?$/i;
// The names of a plain-text file: its extension, case aside.
const TEXT = /\.txt$/i;

function views() {
  return [
    { value: "source", name: t("file.source") },
    { value: "rendered", name: t("file.rendered") },
  ] as const;
}

function isRenderedAt(path: string): boolean {
  return MARKDOWN.test(path) && keptView().rendered !== false;
}

function ViewSwitch(props: { when: boolean; rendered: boolean; onChoose?: () => void }) {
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
// lies on the chrome's gray, as FileMarkdown sets it on a sheet of its own.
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

// The card open in the lane, as `kept` gives it. The form's card is made again only as what it's on
// or the view changes, so that a draft in it stays as threads change.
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

// For the file's own element, 0, its header's height and the room between cards, as the header
// sticks at the top of the sheet and the lane's header beside it is as tall, so that the threads on
// the file start below both.
function topIn(sheet: HTMLElement, element: number, line: HTMLElement): number {
  if (element === 0) return line.offsetHeight + CARD_GAP;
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
function OpenSheet(props: {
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
                class={props.fill === true ? "flex h-full flex-col" : undefined}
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
  // A Markdown, an HTML, or a plain-text file shows rendered, unless the user turned the switch to
  // Source.
  const isHtml = () => HTML.test(props.path);
  const isText = () => TEXT.test(props.path);
  const canRender = () => MARKDOWN.test(props.path) || isHtml() || isText();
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
    if (isText()) return textElementsOf(lines());
    return isHtml() ? [] : elementsOf(lines().join("\n"));
  });
  const elementOn = (range: LineRange | undefined) => elementOf(range, lines().length, elements());
  const openFormOnPart = (onPick: (range: LineRange) => void, marks: string[], shown: string) => {
    const part = partOf(lines(), shown, marks);
    if (part.kind === "lines") onPick(part.range);
    else if (part.kind === "changed") toast.info(t("file.pickedChanged"));
    else toast.info(t("file.pickedOutside"));
  };
  return (
    <OpenSheet
      path={props.path}
      onDiff={false}
      onClose={() => props.onClose()}
      loading={t("file.loading")}
      rendered={isRendered()}
      fill={isRendered() && isHtml()}
      header={
        <>
          <Show when={isRendered() && isHtml()}>
            <Toggle pressed={pointing()} onPressed={setPointing} hint={t("file.pointDoes")}>
              {t("file.point")}
            </Toggle>
          </Show>
          <ViewSwitch
            when={canRender()}
            rendered={isRendered()}
            onChoose={() => setPointing(false)}
          />
        </>
      }
      body={(selected, onPick) => (
        <Show
          when={isRendered()}
          fallback={
            <FileLines path={props.path} lines={lines()} selected={selected()} onPick={onPick} />
          }
        >
          <Show
            when={isHtml()}
            fallback={
              <Show
                when={isText()}
                fallback={
                  <FileMarkdown
                    path={props.path}
                    text={lines().join("\n")}
                    selected={selected()}
                    onPick={onPick}
                  />
                }
              >
                <FileText path={props.path} lines={lines()} selected={selected()} onPick={onPick} />
              </Show>
            }
          >
            <FileHtml
              path={props.path}
              pointing={pointing()}
              onPick={(marks, shown) => openFormOnPart(onPick, marks, shown)}
              onStop={() => setPointing(false)}
            />
          </Show>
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

// The frame that carries the element's line: inside a removed run for the old side, and outside one
// for the new.
function shownIn(sheet: HTMLElement, element: DiffElement | undefined): HTMLElement | undefined {
  if (element === undefined) return undefined;
  const frames = sheet.querySelectorAll<HTMLElement>(`[data-line="${element.at}"]`);
  return [...frames].find(
    (frame) => (frame.closest('[data-side="old"]') !== null) === (element.side === "old"),
  );
}

// A Markdown file shows rendered, unless the user turned the switch to Source or the diff gives
// neither side of the file whole.
function OpenDiff(props: { path: string; onClose: () => void }) {
  const base = createMemo(async () => (await pullRequest()).base);
  const diff = createMemo(() => {
    changesOf(props.path);
    return diffOf(base(), props.path);
  });
  const sides = createMemo(() => (isRenderedAt(props.path) ? sidesOfDiff(diff()) : undefined));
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
      header={<ViewSwitch when={MARKDOWN.test(props.path)} rendered={isRenderedAt(props.path)} />}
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

// A file's own threads lie beside its header, so the questions on no file lie beside the file pane's.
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
 * Shows the file at `path`, from the repository's top, or its pull request's diff where `onDiff` is
 * true, beside the lane of its threads, its header's x calling `onClose`; or, where `path` is
 * undefined, what to do in its place, beside the lane of the questions on no file. Each other file,
 * and each switch between the file and its diff, starts afresh, with no draft of a comment.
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
