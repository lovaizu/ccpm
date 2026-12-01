// The page of a file: the file the user picked, shown again on each change to it, where they pick
// lines or the whole file and comment there, and the lane at the right of the file, at the width
// the user picked, which holds each thread on the file, and the comment being written, beside its
// element, the card open kept with where the user stands in the work.
import { createMemo, createSignal, Errored, Loading, onSettled, Show } from "solid-js";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import CommentForm from "../features/feedback/CommentForm";
import ThreadLane from "../features/feedback/ThreadLane";
import FileLines from "../features/file/FileLines";
import { threadsOn, type LineRange, type Thread } from "../state/feedback";
import { changesOf, linesOf } from "../state/files";
import { usePicked } from "../state/picked";
import { keepWidth, widthOf } from "../state/preferences";
import { keepView, keptView, type Open } from "../state/view";

// The room in pixels between the lane's header and the card below it, as between two cards.
const CARD_GAP = 8;

function PickedFile(props: { path: string }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => {
    changesOf(props.path);
    return linesOf(props.path);
  });
  const threads = () => threadsOn(props.path);
  // The element that a thread shows on: its last line, or the file's last where the file has grown
  // shorter since, or 0, the file's header, for a thread on the whole file or on a file now empty.
  const elementOf = (thread: Thread): number =>
    thread.lines === undefined ? 0 : Math.min(thread.lines.end, lines().length);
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
  // The comment form's card in the lane, beside the last line it's on, or 0 for the whole file, made
  // again only as what it's on changes, so a draft in it stays as threads change.
  const form = createMemo(() => {
    const now = open();
    if (now?.kind !== "form") return undefined;
    return {
      element: now.range?.end ?? 0,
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
        <Panes
          together
          widths={{ lane: widthOf("lane") }}
          onWidth={(_, width) => keepWidth("lane", width)}
        >
          <Pane min="20rem">
            <Loading fallback={<Hint>Loading the file</Hint>}>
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
                    "sticky top-0 z-20 flex h-10 items-center border-b border-rule px-4",
                    isOnFile() ? "bg-mark" : "bg-sheet",
                  ]}
                  data-line={0}
                >
                  <h2 class="min-w-0 truncate font-mono text-code">{props.path}</h2>
                </div>
                <FileLines
                  lines={lines()}
                  selected={selected()}
                  onSelect={(range) => setOpen({ kind: "form", range })}
                />
              </div>
            </Loading>
          </Pane>
          <PaneBorder label="Resize the threads" />
          {/* At the width the user picked, where the page already has it as the lane opens. */}
          <Pane
            id="lane"
            size={widthOf("lane") === undefined ? 35 : (`${widthOf("lane") ?? 0}px` as const)}
            min="18rem"
            class="bg-canvas"
          >
            {/* The lane lays its threads out once the file's lines are there to lie beside. */}
            <Loading>
              <ThreadLane
                threads={threads()}
                elementOf={elementOf}
                topOf={topOf}
                open={openThread()?.id}
                onOpen={(id) => (id === undefined ? close() : setOpen({ kind: "thread", id }))}
                onCommentOnFile={() => setOpen({ kind: "form" })}
                form={form()}
              />
            </Loading>
          </Pane>
        </Panes>
      </Errored>
    </section>
  );
}

export default function FilePage() {
  const [picked] = usePicked();
  return (
    <Show
      when={picked()}
      keyed
      fallback={
        <Hint>
          Pick a file at the side, then press a line to comment on it. Hold Shift to take in the
          lines up to another. Or press the plus beside the file to comment on it as a whole.
        </Hint>
      }
    >
      {(path) => <PickedFile path={path} />}
    </Show>
  );
}
