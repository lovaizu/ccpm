// How the user writes a comment and sends it to the Claude Code session, which opens its thread.
import { toast } from "@ui-sdk/solid/toast";
import { Show } from "solid-js";
import Card from "../../elements/Card";
import Quote from "../../elements/Quote";
import { t } from "../../i18n/language";
import { comment, type LineRange } from "../../state/feedback";
import { showError } from "../../state/notices";
import MessageForm from "./MessageForm";
import { nameOf } from "./place";

export default function CommentForm(props: {
  path: string | undefined;
  range: LineRange | undefined;
  onDiff: boolean;
  draft: string;
  onDraft: (draft: string) => void;
  onSent: (thread: string) => void;
  onCancel: () => void;
}) {
  const isQuestion = () => props.path === undefined;
  const send = async () => {
    const said = isQuestion() ? t("message.asked") : t("message.sent", nameOf(props.range));
    const { id, taken } = await comment(props.path, props.range, props.draft, props.onDiff);
    props.onSent(id);
    void taken.then(() => toast.success(said), showError);
  };
  return (
    <Card>
      <Show when={props.range?.text}>{(text) => <Quote text={text()} />}</Show>
      <MessageForm
        label={isQuestion() ? t("lane.ask") : t("message.commentOn", nameOf(props.range))}
        draft={props.draft}
        onDraft={(draft) => props.onDraft(draft)}
        sendLabel={t("message.send")}
        onSend={send}
        onCancel={() => props.onCancel()}
      />
    </Card>
  );
}
