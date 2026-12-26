// How where a comment stands shows, the same in its thread and on its folded row.
import { Show } from "solid-js";
import Spinner from "../../elements/Spinner";
import { useWords } from "../../i18n/words";
import type { State } from "../../../../../plugins/spot/contract/thread";

export default function StateLabel(props: { state: State }) {
  const t = useWords();
  return (
    <Show
      when={props.state === "doing"}
      fallback={<span class="text-ink-muted">{t(`state.${props.state}`)}</span>}
    >
      <Spinner label={t("state.doing")} />
    </Show>
  );
}
