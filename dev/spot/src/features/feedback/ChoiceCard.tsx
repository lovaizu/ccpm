// How a card of questions to choose shows in its thread: each question under its header's tag, with
// every option and what it means, none picked at first, the one that Claude Code recommends marked
// by a tag, a field to write another answer, and "I don't know"; Send answer once every question has
// an answer; and, once the card ends, the answers that reached Claude Code, or a line that says the
// question closed without one.
import { createSignal, For, type ParentProps, Show } from "solid-js";
import Button from "../../elements/Button";
import TextField from "../../elements/TextField";
import { t } from "../../i18n/language";
import { choose, type Choice, type Question } from "../../state/feedback";
import { showError } from "../../state/notices";
import {
  answersOf,
  NOTHING,
  optionOf,
  withOption,
  withUnknown,
  withWritten,
  type Pick,
} from "./choices";

// A short word in a small gray tag, as a question's header and the mark of a recommendation.
function Tag(props: ParentProps) {
  return <span class="rounded-control bg-hover-deep px-1.5 text-small">{props.children}</span>;
}

// One question of an open card, its options picked as `pick` holds them, a press or a word written
// calling `onPick` with what the user picked then. Its radios, for a question that takes one
// answer, are one group by `name`.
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
        {(option) => {
          const shown = () => optionOf(option.label);
          return (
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
                  {shown().name}
                  <Show when={shown().isRecommended}>
                    <Tag>{t("choice.recommended")}</Tag>
                  </Show>
                </span>
                <span class="block text-ink-muted">{option.description}</span>
              </span>
            </label>
          );
        }}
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

// The answers of an ended card, each under its question, or a line that says that the question
// closed without one.
function Ended(props: { choice: Choice }) {
  return (
    <Show
      when={props.choice.answers}
      fallback={<p class="text-ink-muted italic">{t("choice.closed")}</p>}
    >
      {(answers) => (
        <dl class="flex flex-col gap-1">
          <For each={props.choice.questions}>
            {(question) => (
              <>
                <dt class="text-ink-muted">{question.question}</dt>
                <dd>{answers()[question.question]}</dd>
              </>
            )}
          </For>
        </dl>
      )}
    </Show>
  );
}

/**
 * Shows `choice`, a card of questions that the turn of the comment or reply `id` asked. While it's
 * open, each question takes the user's picks as choices.ts works them out, and Send answer, enabled
 * once every question has an answer, sends the answers, notifying the user of why where the server
 * refuses them, as once the terminal answered first. Once it has ended, it shows the answers that
 * reached Claude Code, or that the question closed without one.
 */
export default function ChoiceCard(props: { id: string; choice: Choice }) {
  // What the user picked for each question, by its place; a question with no pick yet has none.
  const [picks, setPicks] = createSignal<Pick[]>([]);
  const answers = () => answersOf(props.choice.questions, picks(), t("choice.unknown"));
  const send = () => {
    const chosen = answers();
    return chosen === undefined ? undefined : choose(props.id, chosen).catch(showError);
  };
  return (
    <section
      aria-label={t("choice.card")}
      class="flex flex-col gap-4 rounded-panel border border-rule p-3"
    >
      <Show when={props.choice.ended !== true} fallback={<Ended choice={props.choice} />}>
        <For each={props.choice.questions}>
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
        <div class="flex justify-end">
          <Button
            primary
            disabled={answers() === undefined}
            onClick={send}
            pendingAnnouncement={t("choice.sending")}
          >
            {t("choice.send")}
          </Button>
        </div>
      </Show>
    </section>
  );
}
