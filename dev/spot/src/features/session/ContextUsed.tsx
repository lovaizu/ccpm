// How the user looks after Claude Code's conversation from the page: how much of its context is
// used, and Compact conversation and Clear conversation in a menu that the bar opens.
import { createSignal, Show } from "solid-js";
import ActionMenu, { type Action } from "../../elements/ActionMenu";
import Gauge from "../../elements/Gauge";
import Spinner from "../../elements/Spinner";
import { t } from "../../i18n/language";
import { showError } from "../../state/notices";
import { session, upkeep } from "../../state/session";

// Past this percentage of the context used, the header warns, as Claude Code compacts on its own
// once the context runs full.
const COMPACT_PAST = 85;

// Tokens in short, such as 420K or 1M, so the figure fits the header: in English whatever the
// page's language, as Claude Code counts its context so.
function short(tokens: number): string {
  return new Intl.NumberFormat("en", { notation: "compact" }).format(tokens);
}

function UsedGauge() {
  const context = () => session()?.context;
  return (
    <Show
      when={context()}
      fallback={<span class="text-small text-ink-muted">{t("context.unknown")}</span>}
    >
      {(used) => {
        const isFull = () => used().percent > COMPACT_PAST;
        const text = () => `${short(used().tokens)} / ${short(used().window)}`;
        const said = () => t("context.said", text(), used().percent, isFull());
        return (
          <Gauge
            label={t("context.used")}
            value={used().tokens}
            max={used().window}
            text={text()}
            spoken={said()}
            hint={t("context.hint", said())}
            isHigh={isFull()}
          />
        );
      }}
    </Show>
  );
}

const COMMANDS = {
  compact: {
    name: "context.compact",
    description: "context.compactDoes",
    waits: "context.compactWaits",
    runs: "context.compacting",
  },
  clear: {
    name: "context.clear",
    description: "context.clearDoes",
    waits: "context.clearWaits",
    runs: "context.clearing",
  },
} as const;

type Command = keyof typeof COMMANDS;

function actions(): Action[] {
  return (Object.keys(COMMANDS) as Command[]).map((command) => ({
    value: command,
    name: t(COMMANDS[command].name),
    description: t(COMMANDS[command].description),
  }));
}

/**
 * Shows how much of the session's context is used, as a bar against the model's window, in `warn`
 * past 85%, or that it isn't known yet, as after a clear or a compaction until Claude Code's next
 * answer. The bar opens a menu of Compact conversation and Clear conversation, which has Claude Code
 * run `/compact` or `/clear` once the session is idle, saying beside the bar that it waits and that
 * it runs; while one is asked, the menu runs neither.
 */
export default function ContextUsed() {
  const [asked, setAsked] = createSignal<Command | undefined>(undefined);
  const run = async (command: Command) => {
    if (asked() !== undefined) return;
    setAsked(command);
    try {
      await upkeep(command);
    } catch (error) {
      showError(error);
    } finally {
      setAsked(undefined);
    }
  };
  return (
    <span class="flex items-center gap-2">
      <ActionMenu
        label={t("context.menu")}
        actions={actions()}
        disabled={asked() !== undefined}
        onChoose={(value) => void run(value as Command)}
      >
        <UsedGauge />
      </ActionMenu>
      <Show when={asked()}>
        {(command) => (
          <Show when={session()?.isBusy} fallback={<Spinner label={t(COMMANDS[command()].runs)} />}>
            <span class="text-small text-ink-muted" role="status">
              {t(COMMANDS[command()].waits)}
            </span>
          </Show>
        )}
      </Show>
    </span>
  );
}
