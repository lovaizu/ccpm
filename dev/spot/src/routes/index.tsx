// The page of a file: the file the user picked, shown again on each change to it, where they select
// lines and comment on them.
import { createMemo, createSignal, Errored, Loading, Show } from "solid-js";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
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
      <h2 class="sticky top-0 border-b border-rule bg-sheet px-4 py-2 font-mono text-code">
        {props.path}
      </h2>
      <Errored fallback={(error) => <Failure error={error} />}>
        <Loading fallback={<Hint>Loading the file</Hint>}>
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
        <Hint>
          Pick a file at the side, then press a line's number to comment on it. Hold Shift to take
          in the lines up to another.
        </Hint>
      }
    >
      {(path) => <PickedFile path={path} />}
    </Show>
  );
}
