// How a thread shows in its open card in the lane.
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import type {
  Exchange,
  Message,
  Permission,
  Thread,
} from "../../../../../plugins/spot/contract/thread";
import { isUnfinished, isWorking } from "../../../../../plugins/spot/contract/thread";
import Bubble from "../../elements/Bubble";
import Button from "../../elements/Button";
import FileImage from "../../elements/FileImage";
import Markdown, { type ShowImage } from "../../elements/Markdown";
import Quote from "../../elements/Quote";
import { showError } from "../../elements/notices";
import { useWords } from "../../i18n/words";
import ChoiceCard from "./ChoiceCard";
import { type Feedback, messagesOf } from "./feedback";
import MessageForm from "./MessageForm";
import PermissionCard from "./PermissionCard";
import { nameOfThread } from "./place";
import StateLabel from "./StateLabel";

function Note(props: { text: string }) {
  return <p class="text-ink-muted italic">{props.text}</p>;
}

// A path in a worker's words is read from the repository's top, as a worker names a file that way.
function Said(props: { text: string; feedback: Feedback }) {
  const image: ShowImage = (shown) => <FileImage {...shown} read={props.feedback.image} />;
  return <Markdown text={props.text} image={image} files={props.feedback.links} />;
}

function Ended(props: { exchange: Exchange }) {
  const t = useWords();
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

function Written(props: { thread: string; message: Message; isOpen: boolean; feedback: Feedback }) {
  return (
    <>
      {"questions" in props.message ? (
        <ChoiceCard
          thread={props.thread}
          id={props.message.id}
          questions={props.message.questions}
          isOpen={props.isOpen}
          feedback={props.feedback}
        />
      ) : (
        <Said text={props.message.text} feedback={props.feedback} />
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

function SendAgain(props: { exchange: Exchange; onSendAgain: Feedback["sendAgain"] }) {
  const t = useWords();
  const send = async () => {
    const { taken } = await props.onSendAgain(props.exchange.id);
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

export default function ThreadChat(props: { thread: Thread; open: boolean; feedback: Feedback }) {
  const t = useWords();
  const draft = createMemo(() => props.feedback.draft({ reply: { thread: props.thread.id } }));
  const place = () => nameOfThread(t, props.thread);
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
    if (now.length > 0) props.feedback.see(messagesOf(props.thread).map((each) => each.id));
  });
  // A memo, as an effect runs each time its compute does, and `open` is read again on any thread's
  // change.
  const open = createMemo(() => props.open);
  createEffect(open, (now) => {
    // Once the card has opened, as the lane lays it out where it's open.
    if (now) onSettled(() => thread?.scrollIntoView({ block: "nearest" }));
  });
  const resolveThread = () => props.feedback.resolve([props.thread.id]).catch(showError);
  const stopThread = () => props.feedback.stop(props.thread.id).catch(showError);
  const send = async () => {
    const written = draft();
    const { taken } = await props.feedback.reply(props.thread.id, written.text());
    written.clear();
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
                    <PermissionCard
                      id={exchange.id}
                      permission={told}
                      onPermit={props.feedback.permit}
                    />
                  ) : (
                    <Written
                      thread={props.thread.id}
                      message={told}
                      isOpen={index() === props.thread.exchanges.length - 1}
                      feedback={props.feedback}
                    />
                  )
                }
              </For>
              <Ended exchange={exchange} />
              <SendAgain exchange={exchange} onSendAgain={props.feedback.sendAgain} />
              <StateLabel state={exchange.state} />
            </li>
          )}
        </For>
      </ol>
      <div class="mt-4">
        <MessageForm
          label={t("message.replyOn", place())}
          draft={draft().text()}
          onDraft={(text) => draft().write(text)}
          keys={props.feedback}
          sendLabel={t("message.reply")}
          onSend={send}
          actions={
            <>
              {/* Hidden, not taken out, so that the row under the reply field wraps the same as the
                  work starts and ends. */}
              <div class={props.thread.exchanges.some(isWorking) ? undefined : "invisible"}>
                <Button onClick={stopThread} pendingAnnouncement={t("thread.stopping")}>
                  {t("thread.stop")}
                </Button>
              </div>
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
