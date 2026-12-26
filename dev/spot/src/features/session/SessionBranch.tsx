// How the header shows where the session's work stands in git, as GitHub shows a branch and a pull
// request.
import { Show } from "solid-js";
import { Branch, PullRequest } from "../../elements/Icons";
import { useWords } from "../../i18n/words";
import type { Session } from "../../../../../plugins/spot/contract/session";

export default function SessionBranch(props: { session: Session }) {
  const t = useWords();
  return (
    <span class="flex min-w-0 items-center gap-3 text-ink-muted">
      <Show when={props.session.branch}>
        <span class="flex min-w-0 items-center gap-1.5" title={t("header.branch")}>
          <Branch />
          <span class="truncate font-mono text-code">{props.session.branch}</span>
        </span>
      </Show>
      <Show when={props.session.pullRequest}>
        {(pullRequest) => {
          const named = () =>
            t("header.pullRequestIn", pullRequest().number, t(`header.${pullRequest().state}`));
          return (
            <a
              class="flex shrink-0 items-center gap-1.5 font-semibold text-ink underline"
              href={pullRequest().url}
              target="_blank"
              rel="noreferrer"
              aria-label={named()}
              title={named()}
            >
              <PullRequest state={pullRequest().state} />
              {t("header.pullRequest", pullRequest().number)}
            </a>
          );
        }}
      </Show>
    </span>
  );
}
