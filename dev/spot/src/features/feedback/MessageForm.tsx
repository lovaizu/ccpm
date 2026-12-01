// How the user writes a message to the Claude Code session, a comment or a reply, and sends it, by
// the keys of their Claude Code's prompt.
import type { JSX } from "@solidjs/web";
import { toast } from "@ui-sdk/solid/toast";
import { createUniqueId, For, Show } from "solid-js";
import Button from "../../elements/Button";
import TextField from "../../elements/TextField";
import { t } from "../../i18n/language";
import { actionOf, keysShown } from "../../state/keys";

// Breaks the line where the caret is, as Enter does in a textarea, and tells the textarea's
// onValueChange of it as of what the user types.
function breakLine(textarea: HTMLTextAreaElement): void {
  textarea.setRangeText("\n", textarea.selectionStart, textarea.selectionEnd, "end");
  textarea.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak" }));
}

// The keys as one phrase, such as "Shift+Enter or Ctrl+J", each in a <kbd>.
function KeyList(props: { keys: string[] }) {
  return (
    <For each={props.keys}>
      {(key, index) => (
        <>
          <Show when={index() > 0}>{t("message.or")}</Show>
          <kbd>{key}</kbd>
        </>
      )}
    </For>
  );
}

// A quiet line under the field naming the keys that send and those that break a line, as
// `actionOf()` takes them, and nothing of an action that no key does.
function KeysHint(props: { id: string }) {
  const phrases = () => {
    const keys = keysShown();
    return [
      { keys: keys.send, does: t("message.toSend") },
      { keys: keys.newline, does: t("message.toBreak") },
    ].filter((phrase) => phrase.keys.length > 0);
  };
  return (
    <Show when={phrases().length > 0}>
      <p id={props.id} class="mt-1 text-ink-muted">
        <For each={phrases()}>
          {(phrase, index) => (
            <>
              <Show when={index() > 0}>{" · "}</Show>
              <KeyList keys={phrase.keys} /> {phrase.does}
            </>
          )}
        </For>
      </p>
    </Show>
  );
}

/**
 * Shows the message `draft` in a field named by `label`, calling `onDraft` with each change the
 * user makes to it, and focuses the field once shown. Sending it, by a key with which the user's
 * Claude Code submits a prompt or by the button `sendLabel`, calls `onSend` where the draft holds
 * more than spaces and no call of `onSend` is under way, so that one send makes one message, and
 * notifies the user of the message of an Error that `onSend` throws. Where `byKey` is true, the
 * button shows only while no key sends, as where the page couldn't read the keys. A key with which
 * Claude Code inserts a newline breaks the line. A quiet line under the field names these keys once the page
 * has read them. Where `onCancel` is given, a Cancel button calls it. `start` shows at the left of
 * the buttons, which lie at the right, under the field, and wrap to a row below where the width
 * they're given holds no more of them, so none passes its right edge.
 */
export default function MessageForm(props: {
  label: string;
  draft: string;
  onDraft: (draft: string) => void;
  sendLabel: string;
  byKey?: boolean;
  onSend: () => Promise<void>;
  onCancel?: () => void;
  start?: JSX.Element;
}) {
  // A key pressed again before the server holds the message would send it twice.
  let isSending = false;
  const hint = createUniqueId();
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
        describedBy={hint}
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
      <KeysHint id={hint} />
      {/* A button that the row has no room for wraps to the row below, still at the right. */}
      <div class="mt-2 flex flex-wrap justify-end gap-2">
        {props.start}
        <span class="flex-1" />
        <Show when={props.onCancel}>
          {(cancel) => <Button onClick={() => cancel()()}>{t("message.cancel")}</Button>}
        </Show>
        <Show when={props.byKey !== true || keysShown().send.length === 0}>
          <Button
            primary
            disabled={props.draft.trim() === ""}
            onClick={send}
            pendingAnnouncement={t("message.sending")}
          >
            {props.sendLabel}
          </Button>
        </Show>
      </div>
    </>
  );
}
