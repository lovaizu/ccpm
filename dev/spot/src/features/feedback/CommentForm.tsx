// How the user writes a comment on a file's lines, or on the file as a whole, and sends it to the
// Claude Code session, which opens its thread.
import { toast } from "@ui-sdk/solid/toast";
import Panel from "../../elements/Panel";
import { t } from "../../i18n/language";
import { comment, type LineRange } from "../../state/feedback";
import MessageForm from "./MessageForm";
import { nameOf } from "./place";

/**
 * Shows the comment `draft` on the lines in `range` of the file at `path`, or on the whole file
 * where `range` is undefined, calling `onDraft` with each change the user makes to it. Sending it
 * by its key, as MessageForm sends, calls `onSent` with the id of the thread it opened once the
 * server holds it, and notifies the user once the session has taken it, or of why where it didn't.
 * Cancel calls `onCancel`.
 */
export default function CommentForm(props: {
  path: string;
  range: LineRange | undefined;
  draft: string;
  onDraft: (draft: string) => void;
  onSent: (thread: string) => void;
  onCancel: () => void;
}) {
  const send = async () => {
    const place = nameOf(props.range);
    const { id, taken } = await comment(props.path, props.range, props.draft);
    props.onSent(id);
    void taken.then(
      () => toast.success(t("message.sent", place)),
      (error: Error) => toast.error(error.message),
    );
  };
  return (
    <Panel>
      <MessageForm
        label={t("message.commentOn", nameOf(props.range))}
        draft={props.draft}
        onDraft={(draft) => props.onDraft(draft)}
        sendLabel={t("message.send")}
        onSend={send}
        onCancel={() => props.onCancel()}
      />
    </Panel>
  );
}
