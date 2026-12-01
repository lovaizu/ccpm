// How the page shows the Claude Code session it serves: whether its link to the session is being
// made or ended, and nothing while it stands, as the page then shows the session itself.
import { Match, Switch } from "solid-js";
import { t } from "../../i18n/language";
import { link } from "../../state/session";

/**
 * Shows, in a word, that the page is reaching the session or has lost it, and nothing once it
 * stands.
 */
export default function SessionStatus() {
  return (
    <span class="text-small text-ink-muted empty:hidden" role="status">
      <Switch>
        <Match when={link() === "connecting"}>{t("header.connecting")}</Match>
        <Match when={link() === "lost"}>{t("header.disconnected")}</Match>
      </Switch>
    </span>
  );
}
