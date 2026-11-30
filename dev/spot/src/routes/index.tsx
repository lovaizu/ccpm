// The page of a file: the file the user picked, shown again on each change to it, where they pick
// lines or the whole file and comment there, each element that has threads marked in the lane beside
// it, and the conversation pane at the right, where an element's threads open.
import { createMemo, createSignal, Errored, Loading, Show } from "solid-js";
import Button from "../elements/Button";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import Mark from "../elements/Mark";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import CommentForm from "../features/feedback/CommentForm";
import Conversation from "../features/feedback/Conversation";
import FileLines from "../features/file/FileLines";
import { hasUnseenAnswer, threadsOn, type LineRange, type Thread } from "../state/feedback";
import { changesOf, linesOf } from "../state/files";
import { usePicked } from "../state/picked";

/**
 * What is open: the comment form over the file, on lines or on the whole file, or in the
 * conversation pane the threads of one element, the line that they show on, with the one focused.
 */
type Open =
  | { kind: "form"; range: LineRange | undefined }
  | { kind: "threads"; line: number; focused: string | undefined };

// The element that a thread shows on: its last line, or the file's last where the file has grown
// shorter since, or 0, the file's header, for a thread on the whole file or on a file now empty.
function lineOf(thread: Thread, count: number): number {
  return thread.lines === undefined ? 0 : Math.min(thread.lines.end, count);
}

// Whether the thread waits for the answer to its last comment or reply.
function isWaiting(thread: Thread): boolean {
  const last = thread.exchanges.at(-1);
  return last?.answer === undefined && last?.interrupted === undefined;
}

// How the page names the element on `line`, 0 for the file.
function elementName(line: number): string {
  return line === 0 ? "the file" : `line ${line}`;
}

// The thread of `threads` that opens as the user opens them by their mark: the newest with an
// answer they haven't seen, or else the newest.
function firstFocus(threads: Thread[]): Thread | undefined {
  return threads.findLast(hasUnseenAnswer) ?? threads.at(-1);
}

// The mark of the element on `line`, 0 for the file, which has `threads`, with their count, and
// for screen readers how many wait for an answer and how many hold one the user hasn't seen.
function ElementMark(props: {
  line: number;
  threads: Thread[];
  pressed: boolean;
  onClick: () => void;
}) {
  const count = () => props.threads.length;
  const waiting = () => props.threads.filter(isWaiting).length;
  const unseen = () => props.threads.filter(hasUnseenAnswer).length;
  const label = () =>
    [
      `${count()} ${count() === 1 ? "thread" : "threads"} on ${elementName(props.line)}`,
      ...(waiting() > 0 ? [`${waiting()} waiting for an answer`] : []),
      ...(unseen() > 0 ? [`${unseen()} with an answer you haven't seen`] : []),
    ].join(", ");
  return (
    <Mark
      count={count()}
      label={label()}
      pressed={props.pressed}
      unseen={unseen() > 0}
      onClick={() => props.onClick()}
    />
  );
}

function PickedFile(props: { path: string }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => {
    changesOf(props.path);
    return linesOf(props.path);
  });
  const threads = () => threadsOn(props.path);
  const threadsAt = (line: number) =>
    threads().filter((thread) => lineOf(thread, lines().length) === line);
  const [open, setOpen] = createSignal<Open>();
  const [draft, setDraft] = createSignal("");
  // The element whose threads are open, where some are.
  const openLine = () => {
    const now = open();
    return now?.kind === "threads" ? now.line : undefined;
  };
  // The open thread of the open element: the one focused while it's still there, or else the
  // newest, as once the focused one was resolved.
  const focused = (): Thread | undefined => {
    const now = open();
    if (now?.kind !== "threads") return undefined;
    const here = threadsAt(now.line);
    return here.find((thread) => thread.id === now.focused) ?? here.at(-1);
  };
  // The lines that the open form or the open thread is on, up to its element.
  const selected = (): LineRange | undefined => {
    const now = open();
    if (now?.kind === "form") return now.range;
    const thread = focused();
    if (thread?.lines === undefined) return undefined;
    const line = lineOf(thread, lines().length);
    return { start: Math.min(thread.lines.start, line), end: line };
  };
  const close = () => {
    setOpen(undefined);
    setDraft("");
  };
  const lane = (line: number) => (
    <Show when={threadsAt(line).length > 0}>
      <ElementMark
        line={line}
        threads={threadsAt(line)}
        pressed={openLine() === line}
        onClick={() =>
          setOpen(
            openLine() === line
              ? undefined
              : { kind: "threads", line, focused: firstFocus(threadsAt(line))?.id },
          )
        }
      />
    </Show>
  );
  // The line that the comment form lies under, where it's open.
  const formLine = () => {
    const now = open();
    return now?.kind === "form" ? (now.range?.end ?? 0) : undefined;
  };
  // Made again only as what it shows changes, so a draft in it stays as threads change.
  const over = (line: number) => (
    <Show when={formLine() === line}>
      <CommentForm
        path={props.path}
        range={selected()}
        draft={draft()}
        onDraft={setDraft}
        onSent={(id) => {
          setDraft("");
          setOpen({ kind: "threads", line, focused: id });
        }}
        onCancel={close}
      />
    </Show>
  );
  return (
    <section class="h-full">
      <Errored fallback={(error) => <Failure error={error} />}>
        <Loading fallback={<Hint>Loading the file</Hint>}>
          <Panes>
            <Pane min="20rem">
              <div
                class={[
                  "sticky top-0 z-20 border-b border-rule",
                  openLine() === 0 ? "bg-mark" : "bg-sheet",
                ]}
              >
                <div class="flex items-center gap-2 py-2 pl-4">
                  <h2 class="flex-1 font-mono text-code">{props.path}</h2>
                  <Button onClick={() => setOpen({ kind: "form", range: undefined })}>
                    Comment on the file
                  </Button>
                  <span class="flex w-14 shrink-0 justify-center">{lane(0)}</span>
                </div>
                <div class="absolute top-full right-14 left-14 mt-1">{over(0)}</div>
              </div>
              <FileLines
                lines={lines()}
                selected={selected()}
                onSelect={(range) => setOpen({ kind: "form", range })}
                lane={lane}
                over={over}
              />
            </Pane>
            <Show when={focused()}>
              {(thread) => (
                <>
                  <PaneBorder label="Resize the conversation" />
                  <Pane size={35} min="18rem" class="bg-float">
                    <Conversation
                      element={elementName(openLine() ?? 0)}
                      threads={threadsAt(openLine() ?? 0)}
                      focused={thread().id}
                      onFocus={(id) =>
                        setOpen({ kind: "threads", line: openLine() ?? 0, focused: id })
                      }
                      onClose={close}
                    />
                  </Pane>
                </>
              )}
            </Show>
          </Panes>
        </Loading>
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
          lines up to another. Or comment on the file as a whole.
        </Hint>
      }
    >
      {(path) => <PickedFile path={path} />}
    </Show>
  );
}
