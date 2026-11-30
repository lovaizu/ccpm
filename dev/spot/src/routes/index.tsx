// The page of a file: the file the user picked, shown again on each change to it, where they pick
// lines or the whole file and comment there, and where an element's threads lie over it, or show as
// one mark in the lane beside it once closed.
import { createMemo, createSignal, Errored, For, Loading, Show } from "solid-js";
import Button from "../elements/Button";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import Mark from "../elements/Mark";
import CommentForm from "../features/feedback/CommentForm";
import ThreadPanel from "../features/feedback/ThreadPanel";
import FileLines from "../features/file/FileLines";
import { threadsOn, type LineRange, type Thread } from "../state/feedback";
import { changesOf, linesOf } from "../state/files";
import { usePicked } from "../state/picked";

/**
 * What lies open over the file: the comment form, on lines or on the whole file, or the threads of
 * one element, the line that they show on.
 */
type Open = { kind: "form"; range: LineRange | undefined } | { kind: "threads"; line: number };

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

// The mark of the element on `line`, 0 for the file, which has `threads`, with their count, and
// for screen readers how many wait for an answer.
function ElementMark(props: {
  line: number;
  threads: Thread[];
  pressed: boolean;
  onClick: () => void;
}) {
  const count = () => props.threads.length;
  const waiting = () => props.threads.filter(isWaiting).length;
  const label = () =>
    `${count()} ${count() === 1 ? "thread" : "threads"} on ${props.line === 0 ? "the file" : `line ${props.line}`}${waiting() > 0 ? `, ${waiting()} waiting for an answer` : ""}`;
  return (
    <Mark count={count()} label={label()} pressed={props.pressed} onClick={() => props.onClick()} />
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
  // The element whose threads lie open, where some do.
  const openLine = () => {
    const now = open();
    return now?.kind === "threads" ? now.line : undefined;
  };
  // The lines that the open form or the open threads are on, from the first that any of them takes
  // in to the element.
  const selected = (): LineRange | undefined => {
    const now = open();
    if (now?.kind === "form") return now.range;
    const line = openLine();
    // None is selected where the element's threads left the page, as when the session refused them.
    const starts = line === undefined ? [] : threadsAt(line).map((thread) => thread.lines?.start);
    if (line === undefined || line === 0 || starts.length === 0) return undefined;
    return { start: Math.min(line, ...starts.map((start) => start ?? line)), end: line };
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
        onClick={() => setOpen(openLine() === line ? undefined : { kind: "threads", line })}
      />
    </Show>
  );
  // The line that the comment form lies under, where it's open.
  const formLine = () => {
    const now = open();
    return now?.kind === "form" ? (now.range?.end ?? 0) : undefined;
  };
  // Each part is made again only as what it shows changes, so a draft in it stays as threads change.
  const over = (line: number) => (
    <>
      <Show when={formLine() === line}>
        <CommentForm
          path={props.path}
          range={selected()}
          draft={draft()}
          onDraft={setDraft}
          onSent={() => {
            setDraft("");
            setOpen({ kind: "threads", line });
          }}
          onCancel={close}
        />
      </Show>
      <Show when={openLine() === line}>
        <div class="flex flex-col gap-2">
          {/* Keyed by id, so a thread stays, with a draft in it, as the server tells a change. */}
          <For each={threadsAt(line)} keyed={(thread) => thread.id}>
            {(thread) => <ThreadPanel thread={thread()} onClose={close} />}
          </For>
        </div>
      </Show>
    </>
  );
  return (
    <section>
      <Errored fallback={(error) => <Failure error={error} />}>
        <Loading fallback={<Hint>Loading the file</Hint>}>
          <div class="sticky top-0 z-20 border-b border-rule bg-sheet">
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
