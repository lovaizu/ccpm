// How the user writes a comment on a file's lines and sends it to the Claude Code session.
import { Button } from "@ui-sdk/solid/button";
import { Textarea } from "@ui-sdk/solid/textarea";
import { toast } from "@ui-sdk/solid/toast";
import { comment, type LineRange } from "../../state/feedback";
import { actionOf } from "../../state/keys";

// Also in spot's hooks/commands.ts, as the prompt names the lines.
function nameOf(range: LineRange): string {
  return range.start === range.end ? `line ${range.start}` : `lines ${range.start}-${range.end}`;
}

// Breaks the line where the caret is, as Enter does in a textarea, and tells the textarea's
// onValueChange of it as of what the user types.
function breakLine(textarea: HTMLTextAreaElement): void {
  textarea.setRangeText("\n", textarea.selectionStart, textarea.selectionEnd, "end");
  textarea.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak" }));
}

/**
 * Shows the comment `draft` on the lines in `range` of the file at `path`, calling `onDraft` with
 * each change the user makes to it. Sending it, by its button or by a key with which the user's
 * Claude Code submits a prompt, calls `onSent` once the session has taken it, and notifies the user
 * of why where it couldn't. A key with which Claude Code inserts a newline breaks the line. Cancel
 * calls `onCancel`.
 */
export default function CommentForm(props: {
  path: string;
  range: LineRange;
  draft: string;
  onDraft: (draft: string) => void;
  onSent: () => void;
  onCancel: () => void;
}) {
  const send = async () => {
    if (props.draft.trim() === "") return;
    try {
      await comment(props.path, props.range, props.draft);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      toast.error(error.message);
      return;
    }
    toast.success(`Sent your comment on ${nameOf(props.range)} to Claude Code`);
    props.onSent();
  };
  return (
    <div class="my-1 mr-4 ml-14 rounded-md border border-zinc-200 bg-white p-2 font-sans dark:border-zinc-800 dark:bg-zinc-900">
      <Textarea
        aria-label={`Comment on ${nameOf(props.range)}`}
        placeholder={`Comment on ${nameOf(props.range)}`}
        class="min-h-16 w-full"
        autoResize
        value={props.draft}
        onValueChange={(value) => props.onDraft(value)}
        onKeyDown={(event) => {
          const action = actionOf(event);
          if (action === undefined) return;
          event.preventDefault();
          if (action === "send") void send();
          else breakLine(event.currentTarget);
        }}
        ref={(element) => queueMicrotask(() => element.focus())}
      />
      <div class="mt-2 flex justify-end gap-2">
        <Button
          class="rounded px-3 py-1 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          onClick={() => props.onCancel()}
        >
          Cancel
        </Button>
        <Button
          class="rounded bg-zinc-900 px-3 py-1 text-sm text-white disabled:opacity-50 data-[pending]:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          disabled={props.draft.trim() === ""}
          onClick={send}
          pendingAnnouncement="Sending"
        >
          Send to Claude Code
        </Button>
      </div>
    </div>
  );
}
