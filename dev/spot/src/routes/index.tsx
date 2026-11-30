// The page of a file: the file the user picked, shown again on each change to it, where they select
// lines and comment on them.
import { createMemo, createSignal, Errored, Loading, Show } from "solid-js";
import Failure from "../elements/Failure";
import CommentForm from "../features/feedback/CommentForm";
import FileLines from "../features/file/FileLines";
import type { LineRange } from "../state/feedback";
import { changesOf, linesOf } from "../state/files";
import { usePicked } from "../state/picked";

function PickedFile(props: { path: string }) {
  // Read again on each change to the file that the server tells, as Claude Code edits it.
  const lines = createMemo(() => {
    changesOf(props.path);
    return linesOf(props.path);
  });
  const [selected, setSelected] = createSignal<LineRange>();
  const [draft, setDraft] = createSignal("");
  const close = () => {
    setSelected(undefined);
    setDraft("");
  };
  return (
    <section>
      <h2 class="sticky top-0 border-b border-zinc-200 bg-white px-4 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-950">
        {props.path}
      </h2>
      <Errored fallback={(error) => <Failure error={error} />}>
        <Loading fallback={<p class="p-4 text-sm text-zinc-500">Loading the file</p>}>
          <FileLines lines={lines()} selected={selected()} onSelect={setSelected}>
            <Show when={selected()}>
              {(range) => (
                <CommentForm
                  path={props.path}
                  range={range()}
                  draft={draft()}
                  onDraft={setDraft}
                  onSent={close}
                  onCancel={close}
                />
              )}
            </Show>
          </FileLines>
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
        <p class="p-4 text-sm text-zinc-500">
          Pick a file at the side, then press a line's number to comment on it. Hold Shift to take
          in the lines up to another.
        </p>
      }
    >
      {(path) => <PickedFile path={path} />}
    </Show>
  );
}
