// How the user writes a comment on a file's lines, or on the file as a whole, and sends it to the
// Claude Code session, which opens its thread.
import { toast } from "@ui-sdk/solid/toast";
import Panel from "../../elements/Panel";
import { comment, type LineRange } from "../../state/feedback";
import MessageForm from "./MessageForm";
import { nameOf } from "./place";

/**
 * Shows the comment `draft` on the lines in `range` of the file at `path`, or on the whole file
 * where `range` is undefined, calling `onDraft` with each change the user makes to it. Sending it,
 * as MessageForm sends, calls `onSent` with the id of the thread it opened once the session has
 * taken it, and notifies the user of why where it couldn't. Cancel calls `onCancel`.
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
    const thread = await comment(props.path, props.range, props.draft);
    toast.success(`Sent your comment on ${nameOf(props.range)} to Claude Code`);
    props.onSent(thread);
  };
  return (
    <Panel>
      <MessageForm
        label={`Comment on ${nameOf(props.range)}`}
        draft={props.draft}
        onDraft={(draft) => props.onDraft(draft)}
        sendLabel="Send to Claude Code"
        onSend={send}
        onCancel={() => props.onCancel()}
      />
    </Panel>
  );
}
