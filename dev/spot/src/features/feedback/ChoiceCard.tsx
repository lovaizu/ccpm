import { createMemo, For, type ParentProps, Show } from "solid-js";
import Button from "../../elements/Button";
import TextField from "../../elements/lane/TextField";
import { showError } from "../../elements/notices/notices";
import { useWords } from "../../i18n/words";
import type { Question } from "../../../../../plugins/spot/contract/thread";
import type { Feedback } from "./feedback";
import { NOTHING, replyOf, withOption, withUnknown, withWritten, type Choice } from "./choices";

function Tag(props: ParentProps) {
  return <span class="rounded-control bg-hover-deep px-1.5 text-small">{props.children}</span>;
}

function Asked(props: {
  question: Question;
  name: string;
  choice: Choice;
  onChoose: (choice: Choice) => void;
}) {
  const t = useWords();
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
              checked={props.choice.labels.includes(option.label)}
              onChange={() =>
                props.onChoose(withOption(props.question, props.choice, option.label))
              }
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
        value={props.choice.written}
        onValueChange={(written) =>
          props.onChoose(withWritten(props.question, props.choice, written))
        }
        onKeyDown={undefined}
      />
      <label class="flex cursor-pointer gap-2">
        <input
          type={type()}
          name={props.name}
          class="accent-spot"
          checked={props.choice.isUnknown}
          onChange={() => props.onChoose(withUnknown(props.choice))}
        />
        {t("choice.unknown")}
      </label>
    </fieldset>
  );
}

export default function ChoiceCard(props: {
  thread: string;
  id: string;
  questions: Question[];
  isOpen: boolean;
  feedback: Feedback;
}) {
  const t = useWords();
  const draft = createMemo(() => props.feedback.draft({ card: { message: props.id } }));
  const choices = () => draft().choices();
  const answer = () => replyOf(props.questions, choices(), t("choice.unknown"));
  const send = async () => {
    const text = answer();
    if (text === undefined) return;
    const { taken } = await props.feedback.reply(props.thread, text);
    draft().clear();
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
              choice={choices()[index()] ?? NOTHING}
              onChoose={(choice) => {
                const next = [...choices()];
                next[index()] = choice;
                draft().choose(next);
              }}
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
