// How a thread shows over the element it's about: each comment and reply with Claude Code's answer
// to it, the field to reply in, and Resolve.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal, For, Show } from "solid-js";
import Button from "../../elements/Button";
import Panel from "../../elements/Panel";
import { reply, resolve, type Thread } from "../../state/feedback";
import MessageForm from "./MessageForm";
import { nameOf } from "./place";

// One message of the thread: who wrote it, and what.
function Message(props: { from: string; text: string }) {
  return (
    <div>
      <p class="font-semibold text-ink-muted">{props.from}</p>
      <p class="break-words whitespace-pre-wrap">{props.text}</p>
    </div>
  );
}

/**
 * Shows `thread`: each comment and reply in the order sent, each followed by Claude Code's answer,
 * or by a line that says the answer is awaited. A reply, sent as MessageForm sends, goes to the
 * session as the thread's next prompt. Resolve takes the thread off the page, and notifies the user
 * of why where it couldn't; Close calls `onClose`, which leaves the thread marked on its element.
 */
export default function ThreadPanel(props: { thread: Thread; onClose: () => void }) {
  const [draft, setDraft] = createSignal("");
  const place = () => nameOf(props.thread.lines);
  const resolveThread = async () => {
    try {
      await resolve(props.thread.id);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      toast.error(error.message);
    }
  };
  const send = async () => {
    await reply(props.thread.id, draft());
    setDraft("");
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
        <ol class="flex max-h-[50vh] flex-col gap-3 overflow-auto">
          <For each={props.thread.exchanges}>
            {(exchange) => (
              <li class="flex flex-col gap-2">
                <Message from="You" text={exchange.comment} />
                <Show
                  when={exchange.answer}
                  fallback={<p class="text-ink-muted">Waiting for Claude Code's answer</p>}
                >
                  {(answer) => <Message from="Claude Code" text={answer()} />}
                </Show>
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
