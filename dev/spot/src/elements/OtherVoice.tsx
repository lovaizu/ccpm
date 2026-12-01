// How a word in a thread from neither the user nor Claude Code looks: a quiet block at the left,
// set apart from Claude Code's answers by a dashed edge, muted text, and a label that names who it's
// from.
import type { ParentProps } from "solid-js";

/** Shows `children`, its lines broken as written, under `label`, in a dashed block at the left. */
export default function OtherVoice(props: ParentProps<{ label: string }>) {
  return (
    <div class="max-w-[80%] self-start rounded-panel border border-dashed border-rule px-3 py-2 text-ink-muted">
      <p class="font-semibold">{props.label}</p>
      <p class="break-words whitespace-pre-wrap">{props.children}</p>
    </div>
  );
}
