// How a card of questions to choose shows in its thread, open to an answer or not.
import { createSignal, For, type ParentProps, Show } from "solid-js";
import Button from "../../elements/Button";
import TextField from "../../elements/TextField";
import { t } from "../../i18n/language";
import { reply, type Question } from "../../state/feedback";
import { showError } from "../../state/notices";
import { NOTHING, replyOf, withOption, withUnknown, withWritten, type Pick } from "./choices";

function Tag(props: ParentProps) {
  return <span class="rounded-control bg-hover-deep px-1.5 text-small">{props.children}</span>;
}

function Asked(props: {
  question: Question;
  name: string;
  pick: Pick;
  onPick: (pick: Pick) => void;
}) {
  const type = () => (props.question.multiSelect ? "checkbox" : "radio");
  return (
    <fieldset class="flex flex-col gap-2">
      <legend class="mb-2 flex items-center gap-2 font-medium">
        <Tag>{props.question.header}</Tag>
        {props.question.question}
      </legend>
      <For each={props.question.options}>
        {(option) => (
          <label class="flex cursor-pointer gap-2">
            <input
              type={type()}
              name={props.name}
              class="mt-1 accent-spot"
              checked={props.pick.labels.includes(option.label)}
              onChange={() => props.onPick(withOption(props.question, props.pick, option.label))}
            />
            <span>
              <span class="flex items-center gap-2">
                {option.label}
                <Show when={option.label === props.question.recommended}>
                  <Tag>{t("choice.recommended")}</Tag>
                </Show>
              </span>
              <span class="block text-ink-muted">{option.description}</span>
            </span>
          </label>
        )}
      </For>
      <TextField
        label={t("choice.write")}
        value={props.pick.written}
        onValueChange={(written) => props.onPick(withWritten(props.question, props.pick, written))}
        onKeyDown={undefined}
      />
      <label class="flex cursor-pointer gap-2">
        <input
          type={type()}
          name={props.name}
          class="accent-spot"
          checked={props.pick.isUnknown}
          onChange={() => props.onPick(withUnknown(props.pick))}
        />
        {t("choice.unknown")}
      </label>
    </fieldset>
  );
}

/**
 * Shows `questions`, the card of the message `id` that a worker wrote in the thread `thread`, each
 * option with the tag Recommended on the one the worker recommends. While `isOpen`,
 * it takes the user's picks as choices.ts works them out, and Send answer sends them as a reply in
 * the thread once every question has one, as replyOf of choices.ts writes it, notifying the user of
 * why where the server or the session refuses it. Once not open, as a comment or reply follows it in
 * the thread, it shows its questions and options alone, which take no pick.
 */
export default function ChoiceCard(props: {
  thread: string;
  id: string;
  questions: Question[];
  isOpen: boolean;
}) {
  const [picks, setPicks] = createSignal<Pick[]>([]);
  const answer = () => replyOf(props.questions, picks(), t("choice.unknown"));
  const send = async () => {
    const text = answer();
    if (text === undefined) return;
    const { taken } = await reply(props.thread, text);
    setPicks([]);
    void taken.catch(showError);
  };
  return (
    <section
      aria-label={t("choice.card")}
      class="flex flex-col gap-4 rounded-panel border border-rule p-3"
    >
      <fieldset disabled={!props.isOpen} class="contents">
        <For each={props.questions}>
          {(question, index) => (
            <Asked
              question={question}
              name={`${props.id}-${index()}`}
              pick={picks()[index()] ?? NOTHING}
              onPick={(pick) =>
                setPicks((all) => {
                  const next = [...all];
                  next[index()] = pick;
                  return next;
                })
              }
            />
          )}
        </For>
      </fieldset>
      <Show when={props.isOpen}>
        <div class="flex justify-end">
          <Button
            primary
            disabled={answer() === undefined}
            onClick={() => send().catch(showError)}
            pendingAnnouncement={t("choice.sending")}
          >
            {t("choice.send")}
          </Button>
        </div>
      </Show>
    </section>
  );
}
