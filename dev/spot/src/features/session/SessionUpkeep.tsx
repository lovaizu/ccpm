// How the user looks after the session from the page: how much of its context is used, with a word
// to compact once it runs past 85%, and Compact and Clear, which do what /compact and /clear do.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal, Show } from "solid-js";
import Button from "../../elements/Button";
import Spinner from "../../elements/Spinner";
import { session, upkeep } from "../../state/session";

// Past this percentage of the context used, the header says to compact, as Claude Code compacts on
// its own once the context runs full.
const COMPACT_PAST = 85;

function ContextUsed() {
  const context = () => session()?.context;
  const isFull = () => (context() ?? 0) > COMPACT_PAST;
  return (
    <span class={isFull() ? "font-semibold text-warn" : "text-ink-muted"}>
      <Show when={context() !== undefined} fallback="Context used: not yet known">
        Context used: {context()}%<Show when={isFull()}>, time to compact</Show>
      </Show>
    </span>
  );
}

/**
 * A button that has Claude Code run `/<command>` once the session is idle, saying beside it that
 * the command `waits` while a turn runs, and with a turning ring that it `runs` after.
 */
function UpkeepButton(props: {
  command: "compact" | "clear";
  label: string;
  waits: string;
  runs: string;
}) {
  const [isAsked, setAsked] = createSignal(false);
  const run = async () => {
    setAsked(true);
    try {
      await upkeep(props.command);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setAsked(false);
    }
  };
  return (
    <span class="flex items-center gap-2">
      <Button onClick={run}>{props.label}</Button>
      <Show when={isAsked()}>
        <Show when={session()?.isBusy} fallback={<Spinner label={props.runs} />}>
          <span class="text-ink-muted" role="status">
            {props.waits}
          </span>
        </Show>
      </Show>
    </span>
  );
}

/**
 * Shows the percentage of the session's context used, in `warn` with a word to compact past 85%,
 * or that it isn't known yet, as after a clear or a compaction until Claude Code's next answer; and
 * Compact and Clear, each running its command once Claude Code is idle, saying so while it waits.
 */
export default function SessionUpkeep() {
  return (
    <span class="flex items-center gap-3">
      <ContextUsed />
      <UpkeepButton
        command="compact"
        label="Compact"
        waits="Compacts once Claude Code is idle"
        runs="Compacting"
      />
      <UpkeepButton
        command="clear"
        label="Clear"
        waits="Clears once Claude Code is idle"
        runs="Clearing"
      />
    </span>
  );
}
