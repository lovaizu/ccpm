// How the user writes a comment and sends it to the Claude Code session, which opens its thread.
import { toast } from "@ui-sdk/solid/toast";
import { createMemo, Show } from "solid-js";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import Card from "../../elements/Card";
import Quote from "../../elements/Quote";
import { showError } from "../../elements/notices";
import { useWords } from "../../i18n/words";
import type { Feedback } from "./feedback";
import MessageForm from "./MessageForm";
import { nameOf } from "./place";

export default function CommentForm(props: {
  path: string | undefined;
  range: LineRange | undefined;
  onDiff: boolean;
  feedback: Feedback;
  onSent: (thread: string) => void;
  onCancel: () => void;
}) {
  const t = useWords();
  const draft = createMemo(() =>
    props.feedback.draft({
      comment: { ...(props.path !== undefined && { path: props.path }), onDiff: props.onDiff },
    }),
  );
  const isQuestion = () => props.path === undefined;
  const send = async () => {
    const said = isQuestion() ? t("message.asked") : t("message.sent", nameOf(t, props.range));
    const written = draft();
    const { id, taken } = await props.feedback.comment(
      {
        ...(props.path !== undefined && { path: props.path }),
        ...(props.onDiff && { diff: true }),
        ...(props.range !== undefined && { lines: props.range }),
      },
      written.text(),
    );
    written.clear();
    props.onSent(id);
    void taken.then(() => toast.success(said), showError);
  };
  const cancel = () => {
    draft().clear();
    props.onCancel();
  };
  return (
    <Card>
      <Show when={props.range?.text}>{(text) => <Quote text={text()} />}</Show>
      <MessageForm
        label={isQuestion() ? t("lane.ask") : t("message.commentOn", nameOf(t, props.range))}
        draft={draft().text()}
        onDraft={(text) => draft().write(text)}
        keys={props.feedback}
        sendLabel={t("message.send")}
        onSend={send}
        onCancel={cancel}
      />
    </Card>
  );
}
