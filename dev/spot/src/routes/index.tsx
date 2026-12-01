// The page of a file: the file the user picked, shown again on each change to it, where they pick
// lines or the whole file and comment there, a Markdown file shown rendered, its blocks picked in
// place of lines, until the user switches it to its source lines; and the lane at the right of the
// file, at the width the user picked, which holds each thread on the file, and the comment being
// written, beside its element; the card open and the switch kept with where the user stands in the
// work; the x at the right of the file's header closes the file, as an editor's tab does. Before a
// file is picked, or once it's closed, the page lays out the same, saying what to do where the file
// goes and where the threads go in the lane.
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Errored, Loading, onSettled, Show } from "solid-js";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import IconButton from "../elements/IconButton";
import { Cross } from "../elements/Icons";
import { CARD_GAP } from "../elements/Lane";
import { leafLinesOf } from "../elements/Markdown";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import Segments from "../elements/Segments";
import CommentForm from "../features/feedback/CommentForm";
import ThreadLane from "../features/feedback/ThreadLane";
import FileLines from "../features/file/FileLines";
import FileMarkdown from "../features/file/FileMarkdown";
import { t } from "../i18n/language";
import { threadsOn, type LineRange, type Thread } from "../state/feedback";
import { changesOf, linesOf } from "../state/files";
import { useCloseFile, usePicked } from "../state/picked";
import { keepWidth, widthOf } from "../state/preferences";
import { keepView, keptView, type Open } from "../state/view";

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

// The element that a thread whose last line is `line` shows on in the rendered view: the last line
// of the block that the line lies in, or of the last block before it, as a blank line between two
// lies in none, or of the first block for a line above every block, or 0, the file's header, where
// the file holds no block.
function blockOf(blocks: LineRange[], line: number): number {
  const before = blocks.findLast((block) => block.start <= line) ?? blocks[0];
  return before?.end ?? 0;
}

// The file at the left and the lane at the right, at the width the user picked, with the border
// between them that the user drags, scrolling as one, so each card stays beside its element.
function Sheet(props: { file: JSX.Element; lane: JSX.Element }) {
  return (
    <Panes
      together
      widths={{ lane: widthOf("lane") }}
      onWidth={(_, width) => keepWidth("lane", width)}
    >
      <Pane min="20rem">{props.file}</Pane>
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

function PickedFile(props: { path: string; onClose: () => void }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => {
    changesOf(props.path);
    return linesOf(props.path);
  });
  const threads = () => threadsOn(props.path);
  // Whether the file shows rendered: a Markdown file, unless the user turned the switch to Source.
  const isRendered = () => MARKDOWN.test(props.path) && keptView().rendered !== false;
  // The lines that each block of the rendered file comes from, in their order, while it shows so.
  const blocks = createMemo(() => (isRendered() ? leafLinesOf(lines().join("\n")) : []));
  // The element that a thread shows on: its last line, or the file's last where the file has grown
  // shorter since, or, in the rendered view, the block that line lies in, as blockOf() gives it; or
  // 0, the file's header, for a thread on the whole file or on a file now empty.
  const elementOfLines = (range: LineRange): number => {
    const line = Math.min(range.end, lines().length);
    return isRendered() ? blockOf(blocks(), line) : line;
  };
  const elementOf = (thread: Thread): number =>
    thread.lines === undefined ? 0 : elementOfLines(thread.lines);
  // The card open in the lane, as kept, so that the page of the server's next run opens it again.
  // A memo, so that what reads it runs again only as the card changes, not as each answer is seen.
  const open = createMemo(() => keptView().open);
  const setOpen = (card: Open | undefined) => keepView({ open: card });
  const [draft, setDraft] = createSignal("");
  // The open thread, while it's still on the page.
  const openThread = (): Thread | undefined => {
    const now = open();
    return now?.kind === "thread" ? threads().find((thread) => thread.id === now.id) : undefined;
  };
  // The lines that the open form or the open thread is on, up to its element.
  const selected = (): LineRange | undefined => {
    const now = open();
    if (now?.kind === "form") return now.range;
    const thread = openThread();
    if (thread?.lines === undefined) return undefined;
    const line = elementOf(thread);
    return { start: Math.min(thread.lines.start, line), end: line };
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
  const close = () => {
    setOpen(undefined);
    setDraft("");
  };
  // Whether what is open, a form or a thread, is on the file as a whole, which marks the file's
  // header.
  const isOnFile = () =>
    (open()?.kind === "form" || openThread() !== undefined) && selected() === undefined;
  // The comment form's card in the lane, beside the element of the last line it's on, or 0 for the
  // whole file, made again only as what it's on or the view changes, so a draft in it stays as
  // threads change.
  const form = createMemo(() => {
    const now = open();
    if (now?.kind !== "form") return undefined;
    return {
      element: now.range === undefined ? 0 : elementOfLines(now.range),
      view: (
        <CommentForm
          path={props.path}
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
  return (
    <section class="h-full">
      <Errored fallback={(error) => <Failure error={error} />}>
        <Sheet
          file={
            <Loading fallback={<Hint>{t("file.loading")}</Hint>}>
              <div
                ref={(element) => {
                  sheet = element;
                  observer.observe(element);
                }}
              >
                {/* The file's own element, 0, which its threads lie beside, as the lines carry
                    theirs; as tall as the lane's header, so the two read as one strip. */}
                <div
                  class={[
                    "sticky top-0 z-20 flex h-10 items-center gap-3 border-b border-rule pr-2 pl-4",
                    isOnFile() ? "bg-mark" : "bg-sheet",
                  ]}
                  data-line={0}
                >
                  <h2 class="min-w-0 flex-1 truncate font-mono text-code">{props.path}</h2>
                  <Show when={MARKDOWN.test(props.path)}>
                    <Segments
                      label={t("file.view")}
                      options={views()}
                      value={isRendered() ? "rendered" : "source"}
                      onChoose={(view) => keepView({ rendered: view === "rendered" })}
                    />
                  </Show>
                  <IconButton label={t("file.close")} onClick={() => props.onClose()}>
                    <Cross />
                  </IconButton>
                </div>
                <Show
                  when={isRendered()}
                  fallback={
                    <FileLines
                      path={props.path}
                      lines={lines()}
                      selected={selected()}
                      onSelect={(range) => setOpen({ kind: "form", range })}
                    />
                  }
                >
                  <FileMarkdown
                    path={props.path}
                    text={lines().join("\n")}
                    selected={selected()}
                    onSelect={(range) => setOpen({ kind: "form", range })}
                  />
                </Show>
              </div>
            </Loading>
          }
          // The lane lays its threads out once the file's lines are there to lie beside.
          lane={
            <Loading>
              <ThreadLane
                file={{ path: props.path, onCommentOnFile: () => setOpen({ kind: "form" }) }}
                threads={threads()}
                elementOf={elementOf}
                topOf={topOf}
                open={openThread()?.id}
                onOpen={(id) => (id === undefined ? close() : setOpen({ kind: "thread", id }))}
                form={form()}
              />
            </Loading>
          }
        />
      </Errored>
    </section>
  );
}

export default function FilePage() {
  const [picked] = usePicked();
  const closeFile = useCloseFile();
  return (
    <Show
      when={picked()}
      keyed
      fallback={
        <Sheet
          file={
            <>
              {/* As tall as the lane's header, so the two read as one strip, as with a file. */}
              <div class="h-10 border-b border-rule" />
              <Hint>{t("file.pick")}</Hint>
            </>
          }
          lane={
            <ThreadLane
              threads={[]}
              elementOf={() => 0}
              topOf={() => 0}
              open={undefined}
              onOpen={() => undefined}
              form={undefined}
            />
          }
        />
      }
    >
      {(path) => <PickedFile path={path} onClose={closeFile} />}
    </Show>
  );
}
