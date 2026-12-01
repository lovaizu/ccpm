// How the user looks after the session from the page: how much of its context is used, as a bar
// against the model's window with its tokens, in `warn` once it runs past 85%, and Compact and
// Clear, which do what /compact and /clear do.
import type { JSX } from "@solidjs/web";
import { toast } from "@ui-sdk/solid/toast";
import { createSignal, Show } from "solid-js";
import Gauge from "../../elements/Gauge";
import IconButton from "../../elements/IconButton";
import { Clear, Compact } from "../../elements/Icons";
import Spinner from "../../elements/Spinner";
import { session, upkeep } from "../../state/session";

// Past this percentage of the context used, the header warns, as Claude Code compacts on its own
// once the context runs full.
const COMPACT_PAST = 85;

// Tokens in short, such as 420K or 1M, so the figure fits the header.
const TOKENS = new Intl.NumberFormat("en", { notation: "compact" });

function ContextUsed() {
  const context = () => session()?.context;
  return (
    <Show
      when={context()}
      fallback={<span class="text-small text-ink-muted">Context not yet known</span>}
    >
      {(used) => {
        const isFull = () => used().percent > COMPACT_PAST;
        const text = () => `${TOKENS.format(used().tokens)} / ${TOKENS.format(used().window)}`;
        const said = () =>
          `${text()} tokens, ${used().percent}% of the model's window${isFull() ? ", time to compact" : ""}`;
        return (
          <Gauge
            label="Context used"
            value={used().tokens}
            max={used().window}
            text={text()}
            spoken={said()}
            hint={`Context used: ${said()}`}
            isHigh={isFull()}
          />
        );
      }}
    </Show>
  );
}

/**
 * A small icon button, named `label`, that has Claude Code run `/<command>` once the session is
 * idle, saying beside it that the command `waits` while a turn runs, and with a turning ring that it
 * `runs` after.
 */
function UpkeepButton(props: {
  command: "compact" | "clear";
  label: string;
  icon: JSX.Element;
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
      <IconButton label={props.label} onClick={run}>
        {props.icon}
      </IconButton>
      <Show when={isAsked()}>
        <Show when={session()?.isBusy} fallback={<Spinner label={props.runs} />}>
          <span class="text-small text-ink-muted" role="status">
            {props.waits}
          </span>
        </Show>
      </Show>
    </span>
  );
}

/**
 * Shows how much of the session's context is used, as a bar against the model's window with its
 * tokens, such as 420K / 1M, in `warn` past 85%, saying to compact to screen readers and while the
 * pointer rests on it; or that it isn't known yet, as after a clear or a compaction until Claude
 * Code's next answer. Beside it, Compact and Clear, small icon buttons named on hover, each running
 * its command once Claude Code is idle, saying so while it waits.
 */
export default function SessionUpkeep() {
  return (
    <span class="flex items-center gap-3">
      <ContextUsed />
      <span class="flex items-center gap-1">
        <UpkeepButton
          command="compact"
          label="Compact"
          icon={<Compact />}
          waits="Compacts once Claude Code is idle"
          runs="Compacting"
        />
        <UpkeepButton
          command="clear"
          label="Clear"
          icon={<Clear />}
          waits="Clears once Claude Code is idle"
          runs="Clearing"
        />
      </span>
    </span>
  );
}
