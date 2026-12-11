// How where a comment stands shows, in its thread and on its folded row: the ring that turns while
// a worker works on it, and the word alone while it waits or once it's done.
import { Show } from "solid-js";
import Spinner from "../../elements/Spinner";
import { t } from "../../i18n/language";
import type { State } from "../../state/feedback";

/** Shows `state` as its word in the page's language, with a turning ring while it's `doing`. */
export default function StateLabel(props: { state: State }) {
  return (
    <Show
      when={props.state === "doing"}
      fallback={<span class="text-ink-muted">{t(`state.${props.state}`)}</span>}
    >
      <Spinner label={t("state.doing")} />
    </Show>
  );
}
