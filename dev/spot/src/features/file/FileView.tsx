// How the page shows a file, or in PR mode its pull request's diff, beside the lane of its threads,
// and what it shows in their place before a file is picked.
import type { JSX } from "@solidjs/web";
import { toast } from "@ui-sdk/solid/toast";
import {
  createMemo,
  createSignal,
  Errored,
  Loading,
  Match,
  onSettled,
  Show,
  Switch,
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
import { copySelected } from "../../state/copied";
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
import { partOf, spanOf, type Part } from "./htmlLines";
import FileLines from "./FileLines";
import FileHtml from "./FileHtml";
import FileMarkdown from "./FileMarkdown";
import FileText from "./FileText";
import { kindOf } from "./kinds";
import { framesIn, linesSelected, selectedOf } from "./textPick";

function views() {
  return [
    { value: "source", name: t("file.source") },
    { value: "rendered", name: t("file.rendered") },
  ] as const;
}

function isRenderedAt(path: string): boolean {
  return kindOf(path) === "markdown" && keptView().rendered !== false;
}

// A file and its diff start as written, so that none of the prose goes to Haiku until the developer
// asks.
function TranslateToggle(props: {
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
// lies on the chrome's gray, as FileMarkdown and FileText set it on a sheet of its own.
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

// The card open in the lane is kept, so that the page of the server's next run opens it again. A
// press that ends a mouse selection of text on the file's elements opens the form on it.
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
  // A Markdown or an HTML file shows rendered, unless the user turned the switch to Source.
  const kind = () => kindOf(props.path);
  const isHtml = () => kind() === "html";
  const canRender = () => kind() === "markdown" || isHtml();
  const isRendered = () => canRender() && keptView().rendered !== false;
  const [translated, setTranslated] = createSignal(false);
  // A text file shows its lines as written, and by its paragraphs only while translated, as only a
  // paragraph goes to Haiku whole.
  const isParagraphs = () => kind() === "text" && translated();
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
  // An HTML file has no elements, as its threads lie beside its header.
  const elements = createMemo(() => {
    if (isParagraphs()) return textElementsOf(lines());
    if (!isRendered()) return undefined;
    return isHtml() ? [] : elementsOf(lines().join("\n"));
  });
  const elementOn = (range: LineRange | undefined) => elementOf(range, lines().length, elements());
  const openFormOnPart = (onPick: (range: LineRange) => void, part: Part, text?: string) => {
    if (part.kind === "lines") onPick({ ...part.range, ...(text !== undefined && { text }) });
    else if (part.kind === "changed") toast.info(t("file.pickedChanged"));
    else toast.info(t("file.pickedOutside"));
  };
  return (
    <OpenSheet
      path={props.path}
      onDiff={false}
      onClose={() => props.onClose()}
      loading={t("file.loading")}
      rendered={isRendered() || isParagraphs()}
      fill={isRendered() && isHtml()}
      header={
        <>
          <TranslateToggle
            when={kind() === "text" || (kind() === "markdown" && isRendered())}
            pressed={translated()}
            onPressed={setTranslated}
          />
          <Show when={isRendered() && isHtml()}>
            <Toggle pressed={pointing()} onPressed={setPointing}>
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
        <Switch
          fallback={
            <FileLines path={props.path} lines={lines()} selected={selected()} onPick={onPick} />
          }
        >
          <Match when={isRendered() && isHtml()}>
            <FileHtml
              path={props.path}
              pointing={pointing()}
              onPick={(marks, shown) => openFormOnPart(onPick, partOf(lines(), shown, marks))}
              onSelect={(selected) =>
                openFormOnPart(
                  onPick,
                  spanOf(lines(), selected.shown, selected.first, selected.last),
                  selected.text,
                )
              }
              onStop={() => setPointing(false)}
            />
          </Match>
          <Match when={isParagraphs()}>
            <FileText path={props.path} lines={lines()} selected={selected()} onPick={onPick} />
          </Match>
          <Match when={isRendered()}>
            <FileMarkdown
              path={props.path}
              text={lines().join("\n")}
              selected={selected()}
              onPick={onPick}
              translated={translated()}
            />
          </Match>
        </Switch>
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
  const [translated, setTranslated] = createSignal(false);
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
      header={
        <>
          <TranslateToggle
            when={rendered() !== undefined}
            pressed={translated()}
            onPressed={setTranslated}
          />
          <ViewSwitch
            when={kindOf(props.path) === "markdown"}
            rendered={isRenderedAt(props.path)}
          />
        </>
      }
      body={(selected, onPick) => (
        <Show
          when={rendered()}
          fallback={
            <DiffLines
              path={props.path}
              diff={diff()}
              selected={selected()}
              onPick={onPick}
              onSelect={onPick}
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
              translated={translated()}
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
function NoFile() {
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
 * undefined, the file pane's header alone, beside the lane of the questions on no file. Each other
 * file, and each switch between the file and its diff, starts afresh, with no draft of a comment,
 * and as written, translation off. A Markdown file or its diff in the rendered view, and a file
 * that kindOf() of kinds.ts reads as "text", has a toggle of translation in its header. While it's
 * on, the prose shows in the page's language: a Markdown file's in the rendered view, and a text
 * file's by its paragraphs, each an element picked for a comment on its lines. While it's off, a
 * text file shows by its lines. The diff of a text file shows its lines with no toggle, and a code
 * or an HTML file, or its diff, has no toggle and stays as written.
 */
export default function FileView(props: {
  path: string | undefined;
  onDiff: boolean;
  onClose: () => void;
}) {
  return (
    <Show when={props.path} keyed fallback={<NoFile />}>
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
