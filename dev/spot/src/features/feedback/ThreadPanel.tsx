// How a thread shows in its open card in the lane: a chat, the user's comment and replies in bubbles
// at the right and, under each, another AI's quick answer where one came, marked as not Claude
// Code's, then where it stands until Claude Code's answer to it takes that place at the left across
// the card's width, its Markdown rendered, scrolled within the card to the newest message; the field
// to reply in, which sends by its key, and Resolve with a check mark at its bottom left.
import { toast } from "@ui-sdk/solid/toast";
import { createEffect, createSignal, For, Match, Show, Switch } from "solid-js";
import Aside from "../../elements/Aside";
import Bubble from "../../elements/Bubble";
import Button from "../../elements/Button";
import { Check } from "../../elements/Icons";
import Markdown from "../../elements/Markdown";
import Spinner from "../../elements/Spinner";
import { reply, resolve, seeAnswers, type Exchange, type Thread } from "../../state/feedback";
import MessageForm from "./MessageForm";
import { nameOf } from "./place";

// A quiet line under a comment or reply, in the place of its answer.
function Note(props: { text: string }) {
  return <p class="text-ink-muted italic">{props.text}</p>;
}

// What follows the comment or reply `exchange` in the thread: Claude Code's answer, or that the
// user interrupted the turn, once the turn has ended; before that, that the server took it, that it
// waits while Claude Code is busy, or a spinner while the turn that it started runs.
function Answer(props: { exchange: Exchange }) {
  return (
    <Switch>
      <Match when={props.exchange.answer}>{(answer) => <Markdown text={answer()} />}</Match>
      <Match when={props.exchange.interrupted}>
        <Note text="You interrupted Claude Code's turn." />
      </Match>
      <Match when={props.exchange.progress === "running"}>
        <Spinner label="Claude Code is working on it" />
      </Match>
      <Match when={props.exchange.progress === "waiting"}>
        <Note text="Waiting while Claude Code is busy. It goes to Claude Code once it's done." />
      </Match>
      <Match when={props.exchange.progress === "taken"}>
        <Note text="Taken. It goes to Claude Code next." />
      </Match>
    </Switch>
  );
}

// The label of another AI's quick answer, so that the user never takes it for Claude Code's.
const INTERIM_LABEL = "Another AI's quick answer, not Claude Code's";

/**
 * Shows `thread`: each comment and reply in the order sent, each followed by another AI's quick
 * answer of what Claude Code is busy with, under a label that says it isn't Claude Code's, where one
 * came, then by Claude Code's answer, or by a line that says the user interrupted its turn; before
 * that, by a line that says the server took it, then one that says it waits while Claude Code is
 * busy, where it does, then by a spinner with no percentage while the turn that it started runs.
 * While `open` is true, as the user sees it, its messages scroll within it, no taller than half the
 * window, to the newest, as it opens and as each message comes, and it counts each answer in it as
 * seen. As it opens, the page scrolls as little as it takes to show it, as for a thread on the whole
 * file, whose card lies at the lane's top. A reply, sent as MessageForm sends, goes to the session
 * as the thread's next prompt, and the field empties once the server holds it; the user is notified
 * of why where the session didn't take it. The reply sends by its key, with no button, but where no
 * key sends, as MessageForm's `byKey` says. Resolve, with a check mark, says in a tooltip that it
 * takes the thread off the page, takes it off, and notifies the user of why where it couldn't.
 */
export default function ThreadPanel(props: { thread: Thread; open: boolean }) {
  const [draft, setDraft] = createSignal("");
  const place = () => nameOf(props.thread.lines);
  let messages: HTMLOListElement | undefined;
  let thread: HTMLElement | undefined;
  // What's shown of the thread while it's open: each message sent, where each stands, and each
  // quick answer, answer or interruption that came.
  const shown = () =>
    props.open
      ? props.thread.exchanges.map(
          (each) =>
            `${each.id}:${each.progress}:${each.interim ?? ""}:${each.answer ?? ""}:${each.interrupted}`,
        )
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
    <section ref={thread} aria-label={`Thread on ${place()}`} class="scroll-mt-12">
      <ol ref={messages} class="flex max-h-[50vh] flex-col gap-3 overflow-y-auto">
        <For each={props.thread.exchanges}>
          {(exchange) => (
            <li class="flex flex-col gap-3">
              <Bubble>{exchange.comment}</Bubble>
              <Show when={exchange.interim}>
                {(interim) => <Aside label={INTERIM_LABEL}>{interim()}</Aside>}
              </Show>
              <Answer exchange={exchange} />
            </li>
          )}
        </For>
      </ol>
      <div class="mt-4">
        <MessageForm
          label={`Reply on ${place()}`}
          draft={draft()}
          onDraft={setDraft}
          sendLabel="Reply"
          byKey
          onSend={send}
          start={
            <Button
              onClick={resolveThread}
              pendingAnnouncement="Resolving"
              hint="Takes the thread off the page"
            >
              <Check />
              Resolve
            </Button>
          }
        />
      </div>
    </section>
  );
}
