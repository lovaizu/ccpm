// How a thread shows in its open card in the lane: a chat, the user's comment and replies in bubbles
// at the right and, under each, Claude Code's quick word of what it's busy with where one came, then
// what it said as it handed it to a subagent where it did, both muted at the left, then each card of
// questions to choose that its turn asked, then where it stands until Claude Code's answer to it
// takes that place at the left across the card's width,
// its Markdown rendered, scrolled within the card to the newest message; the field to reply in,
// which sends by its key, and Resolve, its word alone, at its bottom right.
import { createEffect, createSignal, For, Match, Show, Switch } from "solid-js";
import Bubble from "../../elements/Bubble";
import Button from "../../elements/Button";
import Markdown, { type ShowImage } from "../../elements/Markdown";
import Spinner from "../../elements/Spinner";
import { t } from "../../i18n/language";
import { reply, resolve, seeAnswers, type Exchange, type Thread } from "../../state/feedback";
import { showError } from "../../state/notices";
import { useFileLinks } from "../../state/picked";
import FileImage from "../file/FileImage";
import ChoiceCard from "./ChoiceCard";
import MessageForm from "./MessageForm";
import { nameOfThread } from "./place";

// A quiet line under a comment or reply, in the place of its answer.
function Note(props: { text: string }) {
  return <p class="text-ink-muted italic">{props.text}</p>;
}

// Claude Code's words, rendered, a path in them read from the repository's top, as Claude Code
// names a file of it: an image of the repository shown, and a link to a file of it opening that
// file in the page.
function Said(props: { text: string }) {
  const image: ShowImage = (shown) => <FileImage {...shown} />;
  return <Markdown text={props.text} image={image} files={useFileLinks()} />;
}

// Claude Code's own words that only say that its answer follows, muted at the left.
function Aside(props: { text: string }) {
  return (
    <div class="text-ink-muted">
      <Said text={props.text} />
    </div>
  );
}

// What follows the comment or reply `exchange` in the thread: Claude Code's answer, or that the
// user interrupted the turn, once the turn has ended; before that, that the server took it, that it
// waits while Claude Code is busy, or a spinner while the turn that it started runs.
function Answer(props: { exchange: Exchange }) {
  return (
    <Switch>
      <Match when={props.exchange.answer}>{(answer) => <Said text={answer()} />}</Match>
      <Match when={props.exchange.interrupted}>
        <Note text={t("thread.interrupted")} />
      </Match>
      <Match when={props.exchange.progress === "running"}>
        <Spinner label={t("thread.working")} />
      </Match>
      <Match when={props.exchange.progress === "waiting"}>
        <Note text={t("thread.waiting")} />
      </Match>
      <Match when={props.exchange.progress === "taken"}>
        <Note text={t("thread.taken")} />
      </Match>
    </Switch>
  );
}

/**
 * Shows `thread`: each comment and reply in the order sent, each followed by Claude Code's quick
 * word of what it's busy with, where one came, then by the sentence that Claude Code handed it to a
 * subagent with, where it did, both in muted text with no label, then by each card of questions to
 * choose that its turn asked, as ChoiceCard shows it, then by Claude Code's answer, the
 * subagent's report where it handed it on, or by a line that says the user interrupted its turn;
 * before that, by a line that says the server took it, then one that says it waits while Claude
 * Code is busy, where it does, then by a spinner with no percentage while the turn that it started
 * runs.
 * While `open` is true, as the user sees it, its messages scroll within it, no taller than half the
 * window, to the newest, as it opens and as each message comes, and it counts each answer in it as
 * seen. As it opens, the page scrolls as little as it takes to show it, as for a thread on the whole
 * file, whose card lies at the lane's top. A reply, sent as MessageForm sends, goes to the session
 * as the thread's next prompt, and the field empties once the server holds it; the user is notified
 * of why where the session didn't take it. The reply sends by its key, with a Reply button only
 * while no key sends, as MessageForm says. Resolve, its word alone at the card's bottom right, says
 * in a tooltip that it takes the thread off the page, takes it off, and notifies the user of why
 * where it couldn't.
 */
export default function ThreadChat(props: { thread: Thread; open: boolean }) {
  const [draft, setDraft] = createSignal("");
  const place = () => nameOfThread(props.thread);
  let messages: HTMLOListElement | undefined;
  let thread: HTMLElement | undefined;
  // What's shown of the thread while it's open: each message sent, where each stands, and each
  // quick word, handoff, card, card's end, answer or interruption that came.
  const shown = () =>
    props.open
      ? props.thread.exchanges.map(
          (each) =>
            `${each.id}:${each.progress}:${each.interim ?? ""}:${each.handoff ?? ""}:${each.choices?.length}:${each.choices?.at(-1)?.ended}:${each.answer ?? ""}:${each.interrupted}`,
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
  const resolveThread = () => resolve(props.thread.id).catch(showError);
  const send = async () => {
    const { taken } = await reply(props.thread.id, draft());
    setDraft("");
    void taken.catch(showError);
  };
  return (
    <section ref={thread} aria-label={t("thread.on", place())} class="scroll-mt-12">
      <ol ref={messages} class="flex max-h-[50vh] flex-col gap-3 overflow-y-auto">
        <For each={props.thread.exchanges}>
          {(exchange) => (
            <li class="flex flex-col gap-3">
              <Bubble>{exchange.comment}</Bubble>
              <Show when={exchange.interim}>{(interim) => <Aside text={interim()} />}</Show>
              <Show when={exchange.handoff}>{(handoff) => <Aside text={handoff()} />}</Show>
              <For each={exchange.choices ?? []}>
                {(choice) => <ChoiceCard id={exchange.id} choice={choice} />}
              </For>
              <Answer exchange={exchange} />
            </li>
          )}
        </For>
      </ol>
      <div class="mt-4">
        <MessageForm
          label={t("message.replyOn", place())}
          draft={draft()}
          onDraft={setDraft}
          sendLabel={t("message.reply")}
          onSend={send}
          actions={
            <Button
              onClick={resolveThread}
              pendingAnnouncement={t("thread.resolving")}
              hint={t("thread.resolveDoes")}
            >
              {t("thread.resolve")}
            </Button>
          }
        />
      </div>
    </section>
  );
}
