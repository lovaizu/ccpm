// How a thread shows in its open card in the lane: a chat of the user's comments and replies and of
// Claude Code's words and questions on each, and the field to reply in.
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  onSettled,
  Show,
  Switch,
} from "solid-js";
import Bubble from "../../elements/Bubble";
import Button from "../../elements/Button";
import Markdown, { type ShowImage } from "../../elements/Markdown";
import Quote from "../../elements/Quote";
import Spinner from "../../elements/Spinner";
import { t } from "../../i18n/language";
import {
  isUnfinished,
  isWorking,
  reply,
  resolve,
  seeAnswers,
  sendAgain,
  stop,
  type Exchange,
  type Thread,
} from "../../state/feedback";
import { showError } from "../../state/notices";
import { useFileLinks } from "../../state/picked";
import FileImage from "../file/FileImage";
import ChoiceCard from "./ChoiceCard";
import MessageForm from "./MessageForm";
import { messagesOf, type Message } from "./messages";
import PermissionCard from "./PermissionCard";
import { nameOfThread } from "./place";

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

function Aside(props: { text: string }) {
  return (
    <div class="text-ink-muted">
      <Said text={props.text} />
    </div>
  );
}

function Answer(props: { exchange: Exchange }) {
  return (
    <Switch>
      <Match when={props.exchange.answer}>{(answer) => <Said text={answer()} />}</Match>
      <Match when={props.exchange.interrupted}>
        <Note text={t("thread.interrupted")} />
      </Match>
      <Match when={props.exchange.failed}>
        {(failed) => <Note text={t("thread.failed", failed())} />}
      </Match>
      <Match when={props.exchange.progress === "running"}>
        <Spinner label={t("thread.working")} />
      </Match>
      <Match when={props.exchange.progress === "deferred"}>
        <Note text={t("thread.deferred")} />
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

function SendAgain(props: { exchange: Exchange }) {
  const send = async () => {
    const { taken } = await sendAgain(props.exchange.id);
    void taken.catch(showError);
  };
  return (
    <Show when={isUnfinished(props.exchange)}>
      <div>
        <Button
          onClick={() => send().catch(showError)}
          pendingAnnouncement={t("thread.sendingAgain")}
        >
          {t("thread.sendAgain")}
        </Button>
      </div>
    </Show>
  );
}

function saidOf(message: Message): string[] {
  if (message.kind === "comment") return message.said;
  return message.kind === "said" ? [message.text] : [];
}

function keyOf(message: Message): string {
  return message.kind === "said" ? `said:${message.nth}` : `${message.kind}:${message.exchange.id}`;
}

// A message of the thread, as messagesOf gives it.
function Shown(props: { message: Message }) {
  const exchange = () => props.message.exchange;
  const comment = () => props.message.kind === "comment";
  const shows = (part: "handoff" | "ending") =>
    props.message.kind === "comment" ? props.message[part] : props.message.kind === part;
  return (
    <>
      <Show when={comment()}>
        <Bubble>{exchange().comment}</Bubble>
      </Show>
      <For each={saidOf(props.message)}>{(said) => <Aside text={said} />}</For>
      <Show when={shows("handoff") && exchange().handoff}>
        {(handoff) => <Aside text={handoff()} />}
      </Show>
      <Show when={comment()}>
        <For each={exchange().choices ?? []}>
          {(choice) => <ChoiceCard id={exchange().id} choice={choice} />}
        </For>
        <For each={exchange().permissions ?? []}>
          {(permission) => <PermissionCard id={exchange().id} permission={permission} />}
        </For>
      </Show>
      <Show when={shows("ending")}>
        <Answer exchange={exchange()} />
        <SendAgain exchange={exchange()} />
      </Show>
    </>
  );
}

/**
 * Shows `thread` as a chat: each comment and reply in the order sent, each followed by what Claude
 * Code said on it before, then its handoff, where each came, muted, then by each card of questions
 * that its turns asked, then by each card of a permission request that its turns and subagents
 * made, then by its answer, or that the user interrupted its work or why it failed, with a button
 * to send it again, and before that by where it stands; a text said before, a handoff, or an answer
 * that came after a later message shows below that message instead, each message in the order it
 * came, as messagesOf gives them. As `open` turns true, the page scrolls the card into view, and no
 * change to a thread scrolls the page. While `open` is true, its messages scroll within it to the
 * newest, and, while they show in the window, it counts each answer in it as seen. A reply, sent as
 * MessageForm sends, goes to the session as the thread's next prompt; Stop, there while Claude
 * Code's work in the thread runs, stops it; and Resolve takes the thread off the page, its work
 * stopped, each notifying the user of why where it fails.
 */
export default function ThreadChat(props: { thread: Thread; open: boolean }) {
  const [draft, setDraft] = createSignal("");
  const place = () => nameOfThread(props.thread);
  let messages: HTMLOListElement | undefined;
  let thread: HTMLElement | undefined;
  const shown = () =>
    props.open
      ? props.thread.exchanges.map(
          (each) =>
            `${each.id}:${each.progress}:${each.handoff ?? ""}:${each.choices?.length}:${each.choices?.at(-1)?.ended}:${each.permissions?.map((permission) => permission.ended).join()}:${each.answer ?? ""}:${each.interrupted}:${each.failed ?? ""}`,
        )
      : [];
  createEffect(shown, (now) => {
    if (now.length === 0) return;
    // Within the card alone, so the file beside it stays where the user left it.
    messages?.scrollTo({ top: messages.scrollHeight });
  });
  const [inView, setInView] = createSignal(false);
  onSettled(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) setInView(entry.isIntersecting);
    });
    if (messages !== undefined) observer.observe(messages);
    return () => observer.disconnect();
  });
  const seen = () => (inView() ? shown() : []);
  createEffect(seen, (now) => {
    if (now.length > 0) seeAnswers(props.thread);
  });
  // A memo, as an effect runs each time its compute does, and `open` is read again on any thread's
  // change.
  const open = createMemo(() => props.open);
  createEffect(open, (now) => {
    // Once the card has opened, as the lane lays it out where it's open.
    if (now) requestAnimationFrame(() => thread?.scrollIntoView({ block: "nearest" }));
  });
  const resolveThread = () => resolve(props.thread.id).catch(showError);
  const stopThread = () => stop(props.thread.id).catch(showError);
  const send = async () => {
    const { taken } = await reply(props.thread.id, draft());
    setDraft("");
    void taken.catch(showError);
  };
  return (
    <section ref={thread} aria-label={t("thread.on", place())} class="scroll-mt-12">
      <ol ref={messages} class="flex max-h-[50vh] flex-col gap-3 overflow-y-auto">
        <Show when={props.thread.lines?.text}>
          {(text) => (
            <li class="max-w-[80%] self-end">
              <Quote text={text()} />
            </li>
          )}
        </Show>
        <For each={messagesOf(props.thread)} keyed={keyOf}>
          {(message) => (
            <li class="flex flex-col gap-3">
              <Shown message={message()} />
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
            <>
              <Show when={props.thread.exchanges.some(isWorking)}>
                <Button onClick={stopThread} pendingAnnouncement={t("thread.stopping")}>
                  {t("thread.stop")}
                </Button>
              </Show>
              <Button onClick={resolveThread} pendingAnnouncement={t("thread.resolving")}>
                {t("thread.resolve")}
              </Button>
            </>
          }
        />
      </div>
    </section>
  );
}
