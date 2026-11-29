// How the page shows the Claude Code session it serves: whether its link to the session stands.
import { Match, Switch } from "solid-js";
import { link } from "../../state/session";

/** Shows, in a word, whether the page reaches the session. */
export default function SessionStatus() {
  return (
    <span class="text-sm text-zinc-500" role="status">
      <Switch>
        <Match when={link() === "connecting"}>Connecting</Match>
        <Match when={link() === "open"}>Connected</Match>
        <Match when={link() === "lost"}>Disconnected</Match>
      </Switch>
    </span>
  );
}
