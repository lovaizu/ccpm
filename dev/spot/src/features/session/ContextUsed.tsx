// How the user looks after Claude Code's conversation from the page.
import { createSignal, Show } from "solid-js";
import ActionMenu, { type Action } from "../../elements/ActionMenu";
import Gauge from "../../elements/Gauge";
import Spinner from "../../elements/Spinner";
import { showError } from "../../elements/notices";
import { useWords, type Words } from "../../i18n/words";
import type { Session } from "../../../../../plugins/spot/contract/session";

// Past this percentage of the context used, the header warns, as Claude Code compacts on its own
// once the context runs full.
const COMPACT_PAST = 85;

// Tokens in short, such as 420K or 1M, so the figure fits the header: in English whatever the
// page's language, as Claude Code counts its context so.
function short(tokens: number): string {
  return new Intl.NumberFormat("en", { notation: "compact" }).format(tokens);
}

function UsedGauge(props: { context: Session["context"] }) {
  const t = useWords();
  const context = () => props.context;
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
    waits: "context.compactWaits",
    runs: "context.compacting",
  },
  clear: {
    name: "context.clear",
    waits: "context.clearWaits",
    runs: "context.clearing",
  },
} as const;

type Command = keyof typeof COMMANDS;

function isCommand(name: string): name is Command {
  return Object.hasOwn(COMMANDS, name);
}

function actions(t: Words): Action<Command>[] {
  return Object.keys(COMMANDS)
    .filter(isCommand)
    .map((command) => ({
      value: command,
      name: t(COMMANDS[command].name),
    }));
}

/** `onUpkeep` settles once Claude Code has run the command, or refused it. */
export default function ContextUsed(props: {
  session: Session;
  onUpkeep(command: "compact" | "clear"): Promise<void>;
}) {
  const t = useWords();
  const [asked, setAsked] = createSignal<Command | undefined>(undefined);
  const run = async (command: Command) => {
    if (asked() !== undefined) return;
    setAsked(command);
    try {
      await props.onUpkeep(command);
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
        actions={actions(t)}
        disabled={asked() !== undefined}
        onChoose={(command) => void run(command)}
      >
        <UsedGauge context={props.session.context} />
      </ActionMenu>
      <Show when={asked()}>
        {(command) => (
          <Show
            when={props.session.isBusy}
            fallback={<Spinner label={t(COMMANDS[command()].runs)} />}
          >
            <span class="text-small text-ink-muted" role="status">
              {t(COMMANDS[command()].waits)}
            </span>
          </Show>
        )}
      </Show>
    </span>
  );
}
