// How a thread shows in its open card in the lane: a chat of the user's comments and replies and of
// the workers' messages and questions on each, and the field to reply in.
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import Bubble from "../../elements/Bubble";
import Button from "../../elements/Button";
import Markdown, { type ShowImage } from "../../elements/Markdown";
import Quote from "../../elements/Quote";
import { t } from "../../i18n/language";
import {
  isUnfinished,
  isWorking,
  reply,
  resolve,
  seeMessages,
  sendAgain,
  stop,
  type Exchange,
  type Message,
  type Permission,
  type Thread,
} from "../../state/feedback";
import { showError } from "../../state/notices";
import { useFileLinks } from "../../state/picked";
import FileImage from "../file/FileImage";
import ChoiceCard from "./ChoiceCard";
import MessageForm from "./MessageForm";
import PermissionCard from "./PermissionCard";
import { nameOfThread } from "./place";
import StateLabel from "./StateLabel";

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

function Ended(props: { exchange: Exchange }) {
  return (
    <>
      <Show when={props.exchange.stopped}>
        <Note text={t("thread.stopped")} />
      </Show>
      <Show when={props.exchange.failed}>
        {(failed) => <Note text={t("thread.failed", failed())} />}
      </Show>
    </>
  );
}

function Written(props: { thread: string; message: Message; isOpen: boolean }) {
  return (
    <>
      {"questions" in props.message ? (
        <ChoiceCard
          thread={props.thread}
          id={props.message.id}
          questions={props.message.questions}
          isOpen={props.isOpen}
        />
      ) : (
        <Said text={props.message.text} />
      )}
    </>
  );
}

function inOrder(exchange: Exchange): Array<Message | Permission> {
  const messages = exchange.messages ?? [];
  const permissions = exchange.permissions ?? [];
  const cardsAfter = (count: number) => permissions.filter((card) => card.after === count);
  return [
    ...messages.flatMap((message, count) => [...cardsAfter(count), message]),
    ...permissions.filter((card) => card.after >= messages.length),
  ];
}

// Changes whenever anything that the chat shows of `exchange` changes.
function shownOf(exchange: Exchange): string {
  const permissions = exchange.permissions?.map((permission) => permission.ended).join();
  return `${exchange.id}:${exchange.state}:${exchange.messages?.length}:${permissions}:${exchange.stopped}:${exchange.failed ?? ""}`;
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

/**
 * Shows `thread` as a chat: each comment and reply in the order sent, each followed by its worker's
 * messages and cards of permission requests in the order they came, its words rendered and its
 * cards of questions, which take an answer while no comment or reply follows, then by that the user
 * stopped its work or why it failed, with a button to send it
 * again, and last by where it stands. As `open` turns true, the page scrolls the card into view, and
 * no change to a thread scrolls the page. While `open` is true, its messages scroll within it to the
 * newest, and, while they show in the window, it counts each message in it as seen. A reply, sent as
 * MessageForm sends, goes to the session as the thread's next reply; Stop, there while any comment
 * or reply in the thread waits or is being done, stops that work; and Resolve takes the thread off
 * the page, its work stopped, each notifying the user of why where it fails.
 */
export default function ThreadChat(props: { thread: Thread; open: boolean }) {
  const [draft, setDraft] = createSignal("");
  const place = () => nameOfThread(props.thread);
  let messages: HTMLOListElement | undefined;
  let thread: HTMLElement | undefined;
  const shown = () => (props.open ? props.thread.exchanges.map(shownOf) : []);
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
    if (now.length > 0) seeMessages(props.thread);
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
        <For each={props.thread.exchanges}>
          {(exchange, index) => (
            <li class="flex flex-col gap-3">
              <Bubble>{exchange.comment}</Bubble>
              <For each={inOrder(exchange)}>
                {(told) =>
                  "request" in told ? (
                    <PermissionCard id={exchange.id} permission={told} />
                  ) : (
                    <Written
                      thread={props.thread.id}
                      message={told}
                      isOpen={index() === props.thread.exchanges.length - 1}
                    />
                  )
                }
              </For>
              <Ended exchange={exchange} />
              <SendAgain exchange={exchange} />
              <StateLabel state={exchange.state} />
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
