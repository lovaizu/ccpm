// How a thread shows in its open card in the lane: a chat, the user's comment and replies in bubbles
// at the right and Claude Code's answer to each at the left across the card's width, its Markdown
// rendered, scrolled within the card to the newest message; the field to reply in, with Close and
// Resolve at its bottom left.
import { toast } from "@ui-sdk/solid/toast";
import { createEffect, createSignal, For, Show } from "solid-js";
import Bubble from "../../elements/Bubble";
import Button from "../../elements/Button";
import Markdown from "../../elements/Markdown";
import { reply, resolve, seeAnswers, type Thread } from "../../state/feedback";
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
      {(answer) => <Markdown text={answer()} />}
    </Show>
  );
}

/**
 * Shows `thread`: each comment and reply in the order sent, each followed by Claude Code's answer,
 * by a line that says the user interrupted its turn, or by a line that says the answer is awaited.
 * While `open` is true, as the user sees it, its messages scroll within it, no taller than half the
 * window, to the newest, as it opens and as each message comes, and it counts each answer in it as
 * seen. As it opens, the page scrolls as little as it takes to show it, as for a thread on the whole
 * file, whose card lies at the lane's top. A reply, sent as MessageForm sends, goes
 * to the session as the thread's next prompt, and the field empties once the server holds it; the
 * user is notified of why where the session didn't take it. Resolve takes the thread off the page,
 * and notifies the user of why where it couldn't; Close calls `onClose`.
 */
export default function ThreadPanel(props: { thread: Thread; open: boolean; onClose: () => void }) {
  const [draft, setDraft] = createSignal("");
  const place = () => nameOf(props.thread.lines);
  let messages: HTMLOListElement | undefined;
  let thread: HTMLElement | undefined;
  // What's shown of the thread while it's open: each message sent, and each answer or interruption
  // that came.
  const shown = () =>
    props.open
      ? props.thread.exchanges.map((each) => `${each.id}:${each.answer ?? ""}:${each.interrupted}`)
      : [];
  createEffect(shown, (now) => {
    if (now.length === 0) return;
    seeAnswers(props.thread);
    // Within the card alone, so the file beside it stays where the user left it.
    messages?.scrollTo({ top: messages.scrollHeight });
  });
  createEffect(
    () => props.open,
    (open) => {
      // Once the card has opened, as the lane lays it out where it's open.
      if (open) requestAnimationFrame(() => thread?.scrollIntoView({ block: "nearest" }));
    },
  );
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
    <section ref={thread} aria-label={`Thread on ${place()}`} class="scroll-mt-12 pb-1">
      <ol ref={messages} class="flex max-h-[50vh] flex-col gap-3 overflow-y-auto">
        <For each={props.thread.exchanges}>
          {(exchange) => (
            <li class="flex flex-col gap-3">
              <Bubble>{exchange.comment}</Bubble>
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
          start={
            <>
              <Button onClick={() => props.onClose()}>Close</Button>
              <Button onClick={resolveThread} pendingAnnouncement="Resolving">
                Resolve
              </Button>
            </>
          }
        />
      </div>
    </section>
  );
}
