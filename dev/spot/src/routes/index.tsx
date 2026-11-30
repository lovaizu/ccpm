// The page of a file: the file the user picked, shown again on each change to it, where they pick
// lines or the whole file and comment there, and where each thread lies over the element it's
// about, or shows as a mark there once closed.
import { createMemo, createSignal, Errored, For, Loading, Show } from "solid-js";
import Button from "../elements/Button";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import Mark from "../elements/Mark";
import CommentForm from "../features/feedback/CommentForm";
import { nameOf } from "../features/feedback/place";
import ThreadPanel from "../features/feedback/ThreadPanel";
import FileLines from "../features/file/FileLines";
import { threadsOn, type LineRange, type Thread } from "../state/feedback";
import { changesOf, linesOf } from "../state/files";
import { usePicked } from "../state/picked";

/** What lies open over the file: the comment form, on lines or on the whole file, or a thread. */
type Open = { kind: "form"; range: LineRange | undefined } | { kind: "thread"; id: string };

// The line that a thread shows on: its last, or the file's last where the file has grown shorter
// since, or 0, the top of the file, for a thread on the whole file or on a file now empty.
function lineOf(thread: Thread, count: number): number {
  return thread.lines === undefined ? 0 : Math.min(thread.lines.end, count);
}

function PickedFile(props: { path: string }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => {
    changesOf(props.path);
    return linesOf(props.path);
  });
  const threads = () => threadsOn(props.path);
  const [open, setOpen] = createSignal<Open>();
  const [draft, setDraft] = createSignal("");
  const opened = () => {
    const now = open();
    return now?.kind === "thread" ? threads().find((thread) => thread.id === now.id) : undefined;
  };
  const selected = () => {
    const now = open();
    return now?.kind === "form" ? now.range : opened()?.lines;
  };
  const close = () => {
    setOpen(undefined);
    setDraft("");
  };
  const marks = (line: number) => (
    <For each={threads().filter((thread) => lineOf(thread, lines().length) === line)}>
      {(thread) => {
        const waiting = () => thread.exchanges.at(-1)?.answer === undefined;
        return (
          <Mark
            label={`Thread on ${nameOf(thread.lines)}, ${thread.exchanges.length} sent${waiting() ? ", waiting for an answer" : ""}`}
            pressed={opened()?.id === thread.id}
            onClick={() =>
              setOpen(opened()?.id === thread.id ? undefined : { kind: "thread", id: thread.id })
            }
          >
            {thread.exchanges.length}
            {waiting() ? "…" : ""}
          </Mark>
        );
      }}
    </For>
  );
  // The line that the comment form lies under, where it's open.
  const formLine = () => {
    const now = open();
    return now?.kind === "form" ? (now.range?.end ?? 0) : undefined;
  };
  // The id of the thread that lies open, where it shows on the line `line`.
  const openedOn = (line: number) => {
    const thread = opened();
    return thread !== undefined && lineOf(thread, lines().length) === line ? thread.id : undefined;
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
          onSent={(id) => {
            setDraft("");
            setOpen({ kind: "thread", id });
          }}
          onCancel={close}
        />
      </Show>
      <Show when={openedOn(line)} keyed>
        {(id) => (
          <Show when={threads().find((thread) => thread.id === id)}>
            {(thread) => <ThreadPanel thread={thread()} onClose={close} />}
          </Show>
        )}
      </Show>
    </>
  );
  return (
    <section>
      <Errored fallback={(error) => <Failure error={error} />}>
        <Loading fallback={<Hint>Loading the file</Hint>}>
          <div class="sticky top-0 z-20 border-b border-rule bg-sheet">
            <div class="flex items-center gap-2 px-4 py-2">
              <h2 class="flex-1 font-mono text-code">{props.path}</h2>
              {marks(0)}
              <Button onClick={() => setOpen({ kind: "form", range: undefined })}>
                Comment on the file
              </Button>
            </div>
            <div class="absolute top-full right-4 left-14 mt-1">{over(0)}</div>
          </div>
          <FileLines
            lines={lines()}
            selected={selected()}
            onSelect={(range) => setOpen({ kind: "form", range })}
            marks={marks}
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
