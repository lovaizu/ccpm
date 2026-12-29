import { Match, Switch } from "solid-js";
import { useWords } from "../../i18n/words";

export default function SessionLink(props: { link: "connecting" | "open" | "lost" }) {
  const t = useWords();
  return (
    <span class="text-small text-ink-muted empty:hidden" role="status">
      <Switch>
        <Match when={props.link === "connecting"}>{t("header.connecting")}</Match>
        <Match when={props.link === "lost"}>{t("header.disconnected")}</Match>
      </Switch>
    </span>
  );
}
