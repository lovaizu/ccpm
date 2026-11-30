// How the user writes a message to the Claude Code session, a comment or a reply, and sends it, by
// the keys of their Claude Code's prompt.
import type { JSX } from "@solidjs/web";
import { toast } from "@ui-sdk/solid/toast";
import { Show } from "solid-js";
import Button from "../../elements/Button";
import TextField from "../../elements/TextField";
import { actionOf } from "../../state/keys";

// Breaks the line where the caret is, as Enter does in a textarea, and tells the textarea's
// onValueChange of it as of what the user types.
function breakLine(textarea: HTMLTextAreaElement): void {
  textarea.setRangeText("\n", textarea.selectionStart, textarea.selectionEnd, "end");
  textarea.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak" }));
}

/**
 * Shows the message `draft` in a field named by `label`, calling `onDraft` with each change the
 * user makes to it, and focuses the field once shown. Sending it, by the button `sendLabel` or by a
 * key with which the user's Claude Code submits a prompt, calls `onSend` where the draft holds more
 * than spaces and no call of `onSend` is under way, so that one send makes one message, and
 * notifies the user of the message of an Error that `onSend` throws. A key with which Claude Code
 * inserts a newline breaks the line. Where `onCancel` is given, a Cancel button calls it. `start`
 * shows at the left of the buttons, which lie at the right, under the field, and wrap to a row
 * below where the width they're given holds no more of them, so none passes its right edge.
 */
export default function MessageForm(props: {
  label: string;
  draft: string;
  onDraft: (draft: string) => void;
  sendLabel: string;
  onSend: () => Promise<void>;
  onCancel?: () => void;
  start?: JSX.Element;
}) {
  // A key pressed again before the server holds the message would send it twice.
  let isSending = false;
  const send = async () => {
    if (isSending || props.draft.trim() === "") return;
    isSending = true;
    try {
      await props.onSend();
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      toast.error(error.message);
    } finally {
      isSending = false;
    }
  };
  return (
    <>
      <TextField
        label={props.label}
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
      {/* A button that the row has no room for wraps to the row below, still at the right. */}
      <div class="mt-2 flex flex-wrap justify-end gap-2">
        {props.start}
        <span class="flex-1" />
        <Show when={props.onCancel}>
          {(cancel) => <Button onClick={() => cancel()()}>Cancel</Button>}
        </Show>
        <Button
          primary
          disabled={props.draft.trim() === ""}
          onClick={send}
          pendingAnnouncement="Sending"
        >
          {props.sendLabel}
        </Button>
      </div>
    </>
  );
}
