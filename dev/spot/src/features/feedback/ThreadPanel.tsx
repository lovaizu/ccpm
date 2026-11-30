// How a thread shows over the element it's about: a chat, the user's comment and replies in bubbles
// at the right and Claude Code's answer to each at the left across the thread's width, scrolled to
// the newest message; the field to reply in, and Resolve.
import { toast } from "@ui-sdk/solid/toast";
import { createEffect, createSignal, For, Show } from "solid-js";
import Button from "../../elements/Button";
import Panel from "../../elements/Panel";
import { reply, resolve, type Thread } from "../../state/feedback";
import MessageForm from "./MessageForm";
import { nameOf } from "./place";

// What follows a comment or reply in the thread: Claude Code's answer, that the user interrupted
// the turn, or that the answer is awaited.
function Answer(props: { answer: string | undefined; interrupted: boolean }) {
  return (
    <Show
      when={props.answer}
      fallback={
        <p class="text-ink-muted italic">
          {props.interrupted
            ? "You interrupted Claude Code's turn."
            : "Waiting for Claude Code's answer"}
        </p>
      }
    >
      {(answer) => <p class="break-words whitespace-pre-wrap">{answer()}</p>}
    </Show>
  );
}

/**
 * Shows `thread`: each comment and reply in the order sent, each followed by Claude Code's answer,
 * by a line that says the user interrupted its turn, or by a line that says the answer is awaited,
 * scrolled to the newest as it opens and as each message comes. A reply, sent as MessageForm sends,
 * goes to the session as the thread's next prompt, and the field empties once the server holds it;
 * the user is notified of why where the session didn't take it. Resolve takes the thread off the
 * page, and notifies the user of why where it couldn't; Close calls `onClose`, which leaves the
 * thread's mark beside its element.
 */
export default function ThreadPanel(props: { thread: Thread; onClose: () => void }) {
  const [draft, setDraft] = createSignal("");
  const place = () => nameOf(props.thread.lines);
  let messages: HTMLOListElement | undefined;
  // What's shown of the thread: each message sent, and each answer or interruption that came.
  const shown = () =>
    props.thread.exchanges.map((each) => `${each.id}:${each.answer ?? ""}:${each.interrupted}`);
  createEffect(shown, () => {
    if (messages !== undefined) messages.scrollTop = messages.scrollHeight;
  });
  const resolveThread = async () => {
    try {
      await resolve(props.thread.id);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      toast.error(error.message);
    }
  };
  const send = async () => {
    const { taken } = await reply(props.thread.id, draft());
    setDraft("");
    void taken.catch((error: Error) => toast.error(error.message));
  };
  return (
    <Panel>
      <section aria-label={`Thread on ${place()}`}>
        <div class="mb-2 flex items-center justify-between gap-2">
          <h3 class="font-semibold">Thread on {place()}</h3>
          <div class="flex gap-2">
            <Button onClick={() => props.onClose()}>Close</Button>
            <Button onClick={resolveThread} pendingAnnouncement="Resolving">
              Resolve
            </Button>
          </div>
        </div>
        <ol ref={messages} class="flex max-h-[50vh] flex-col gap-3 overflow-auto">
          <For each={props.thread.exchanges}>
            {(exchange) => (
              <li class="flex flex-col gap-3">
                <p class="max-w-[80%] self-end rounded-bubble bg-bubble px-3 py-2 break-words whitespace-pre-wrap">
                  {exchange.comment}
                </p>
                <Answer answer={exchange.answer} interrupted={exchange.interrupted === true} />
              </li>
            )}
          </For>
        </ol>
        <div class="mt-3">
          <MessageForm
            label={`Reply on ${place()}`}
            draft={draft()}
            onDraft={setDraft}
            sendLabel="Reply"
            onSend={send}
          />
        </div>
      </section>
    </Panel>
  );
}
